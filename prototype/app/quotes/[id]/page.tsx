'use client';

// Configure quote (UI sketch screen 2), the designer's main screen. The form edits the quote; the
// engine (lib/engine) prices it from the price list valid today. This page holds no prices or
// rules of its own.

import React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Check, Eye, Lock, Send } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { NumberField } from '@/components/quote/NumberField';
import { PricePanel } from '@/components/quote/PricePanel';
import { RuleChecks } from '@/components/quote/RuleChecks';
import { ShapeIcon } from '@/components/quote/ShapeIcon';
import { StatusChip } from '@/components/quote/chips';
import { formatDate, formatMetres, formatNumber, priceListForDate } from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';
import type { Quote } from '@/lib/pike-types';

const CUSTOMER_TYPES = { furniture_maker: 'furniture maker', fabric_brand: 'fabric brand', retailer: 'retailer' } as const;

const inputClass =
  'w-full px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container disabled:bg-surface-container-low disabled:text-on-surface-variant';
const labelClass = 'block text-xs font-medium text-on-surface-variant mb-1.5';
const cardClass = 'bg-surface-container-lowest rounded-xl border border-outline-variant p-6';

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className={cardClass} aria-label={title}>
      <div className="mb-4">
        <h2 className="text-base font-bold font-headline text-on-surface">{title}</h2>
        {subtitle && <p className="text-xs text-on-surface-variant mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: Array<{ value: T; label: string; icon?: React.ReactNode }>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-lg border border-outline-variant overflow-hidden">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm border-r last:border-r-0 border-outline-variant transition-colors ${
              selected
                ? 'bg-primary-container text-on-primary font-semibold'
                : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container disabled:hover:bg-surface-container-lowest'
            } disabled:cursor-not-allowed`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function ConfigureQuotePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const store = usePikeStore();
  const { state, hydrated, priceOf, updateDraft, setPriceOverride, clearPriceOverrides, pushToast } = store;

  const quote = state.quotes.find((q) => q.id === id);

  if (!hydrated) {
    return (
      <AppShell headerLeft={<span className="text-sm text-on-surface-variant">Loading…</span>} footerText="">
        <p className="text-sm text-on-surface-variant">Loading…</p>
      </AppShell>
    );
  }

  if (!quote) {
    return (
      <AppShell headerLeft={<h1 className="text-xl font-bold font-headline text-primary">Quote not found</h1>} footerText="">
        <p className="text-sm">
          There is no quote with this link in this browser.{' '}
          <Link href="/" className="text-primary font-semibold hover:underline">
            Back to quotes
          </Link>
        </p>
      </AppShell>
    );
  }

  const price = priceOf(quote);
  const editable = quote.status === 'draft';
  const customer = state.customers.find((c) => c.id === quote.customerId);
  const format = state.catalogue.bookFormats.find((f) => f.id === quote.bookFormatId);
  const shape = state.catalogue.swatchShapes.find((s) => s.id === quote.swatchShapeId);
  const list = state.priceLists.find((l) => l.id === price.priceListId) ?? priceListForDate(state.priceLists, state.settings.todayIso);
  const edit = (patch: Partial<Quote> | ((q: Quote) => Quote)) =>
    updateDraft(quote.id, (prev) => (typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }));

  const handleCustomerChange = (customerId: string) => {
    if (quote.selectedColourIds.length > 0 && !window.confirm('Changing the customer clears the chosen colours and deliveries. Carry on?')) {
      return;
    }
    const next = state.customers.find((c) => c.id === customerId);
    const address = next?.addresses.find((a) => a.active && a.isDefault) ?? next?.addresses.find((a) => a.active);
    edit({
      customerId,
      selectedColourIds: [],
      deliveries: address ? [{ addressId: address.id, books: quote.quantity }] : [],
    });
  };

  const toggleColour = (colourId: string) =>
    edit((q) => ({
      ...q,
      selectedColourIds: q.selectedColourIds.includes(colourId)
        ? q.selectedColourIds.filter((c) => c !== colourId)
        : [...q.selectedColourIds, colourId],
    }));

  const setFabricColours = (colourIds: string[], on: boolean) =>
    edit((q) => ({
      ...q,
      selectedColourIds: on
        ? [...new Set([...q.selectedColourIds, ...colourIds])]
        : q.selectedColourIds.filter((c) => !colourIds.includes(c)),
    }));

  const setDeliveryBooks = (addressId: string, books: number) =>
    edit((q) => {
      const others = q.deliveries.filter((d) => d.addressId !== addressId);
      return { ...q, deliveries: books > 0 ? [...others, { addressId, books }] : others };
    });

  const handleSend = () => {
    const result = store.sendQuote(quote.id);
    pushToast(result.message, result.ok ? 'success' : 'error');
  };
  const handleRevision = () => {
    const revision = store.createRevision(quote.id);
    if (revision) {
      pushToast(`Rev ${revision.revision} created as a draft. Rev ${quote.revision} is now superseded.`, 'info');
      router.push(`/quotes/${revision.id}`);
    }
  };
  const runAction = (action: (id: string) => { ok: boolean; message: string }) => {
    const result = action(quote.id);
    pushToast(result.message, result.ok ? 'success' : 'error');
  };

  const allocated = quote.deliveries.reduce((sum, d) => sum + (d.books > 0 ? d.books : 0), 0);
  const addresses = customer
    ? customer.addresses.filter((a) => a.active || quote.deliveries.some((d) => d.addressId === a.id))
    : [];
  const fabrics = customer
    ? customer.fabrics.filter((f) => f.active || f.colours.some((c) => quote.selectedColourIds.includes(c.id)))
    : [];
  const fitPct = price.bookCapacity > 0 ? Math.min(100, (price.selectedSwatchCount / price.bookCapacity) * 100) : 100;
  const overFit = price.selectedSwatchCount > price.bookCapacity;

  return (
    <AppShell
      headerLeft={
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" aria-label="Back to quotes" className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-xl font-bold font-headline text-primary tracking-tight whitespace-nowrap">
            {quote.quoteNumber} · Rev {quote.revision}
          </h1>
          <StatusChip status={quote.status} />
        </div>
      }
      headerRight={
        <>
          {editable && <span className="text-xs text-on-surface-variant">Changes save in this browser as you type</span>}
          <Link
            href={`/quotes/${quote.id}/preview`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-primary border border-outline-variant hover:bg-surface-container"
          >
            <Eye className="w-4 h-4" />
            Preview quote
          </Link>
          {editable && (
            <button
              type="button"
              onClick={handleSend}
              disabled={!price.canSend}
              title={price.canSend ? undefined : price.blockers[0]}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-on-primary bg-primary-container hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              Send quote
            </button>
          )}
          {quote.status === 'sent' && (
            <>
              <button type="button" onClick={() => runAction(store.declineQuote)} className="px-3.5 py-2 rounded-lg text-sm font-semibold text-on-surface border border-outline-variant hover:bg-surface-container">
                Mark declined
              </button>
              <button type="button" onClick={() => runAction(store.acceptQuote)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-on-primary bg-primary-container hover:bg-primary">
                <Check className="w-4 h-4" />
                Mark accepted
              </button>
            </>
          )}
          {['sent', 'declined', 'expired'].includes(quote.status) && (
            <button type="button" onClick={handleRevision} className="px-3.5 py-2 rounded-lg text-sm font-semibold text-primary border border-outline-variant hover:bg-surface-container">
              New revision
            </button>
          )}
        </>
      }
      footerText={
        list
          ? `Priced with ${price.priceListName || list.name} (${editable ? `live since ${formatDate(list.validFrom)}` : `the list in force on ${formatDate(price.pricedOn)}`}). Costs and rules come from the price list; this screen only reads them.`
          : 'No price list is valid today.'
      }
    >
      {!editable && (
        <div className="px-4 py-3 rounded-xl bg-secondary-container/50 border border-outline-variant text-sm text-primary flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            This quote is {quote.status} and locked: it shows the price saved when it was sent on {formatDate(quote.sentAt)}.
            {['sent', 'declined', 'expired'].includes(quote.status) && ' To change it, make a new revision.'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <fieldset disabled={!editable} className="space-y-6 min-w-0">
            <Card title="Customer and job">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="customer" className={labelClass}>
                    Customer
                  </label>
                  <select id="customer" value={quote.customerId} onChange={(e) => handleCustomerChange(e.target.value)} className={inputClass}>
                    {state.customers
                      .filter((c) => c.active || c.id === quote.customerId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({CUSTOMER_TYPES[c.type]})
                        </option>
                      ))}
                  </select>
                  {customer && (
                    <p className="text-xs text-on-surface-variant mt-1">
                      Contact {customer.contactName} ·{' '}
                      <Link href={`/customers/${customer.id}`} className="text-primary font-medium hover:underline">
                        Customer page
                      </Link>
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="end-use" className={labelClass}>
                    End use
                  </label>
                  <select id="end-use" value={quote.endUseId} onChange={(e) => edit({ endUseId: e.target.value })} className={inputClass}>
                    {state.catalogue.endUses
                      .filter((u) => u.active || u.id === quote.endUseId)
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reference" className={labelClass}>
                    Customer reference
                  </label>
                  <input id="reference" value={quote.customerReference} onChange={(e) => edit({ customerReference: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="date-required" className={labelClass}>
                    Date required
                  </label>
                  <input
                    id="date-required"
                    type="date"
                    value={quote.dateRequired}
                    onChange={(e) => edit({ dateRequired: e.target.value })}
                    className={inputClass}
                    aria-describedby="lead-time-help"
                  />
                </div>
                <p id="lead-time-help" className={`sm:col-span-2 text-xs -mt-2 ${price.leadTimeBand ? 'text-on-surface-variant' : 'text-error'}`} data-testid="lead-time-help">
                  {price.leadTimeExplanation}
                </p>
                <div className="sm:col-span-2">
                  <label htmlFor="notes" className={labelClass}>
                    Notes (printed on the quote; they do not change the price)
                  </label>
                  <textarea id="notes" rows={2} value={quote.notes} onChange={(e) => edit({ notes: e.target.value })} className={inputClass} />
                </div>
              </div>
            </Card>

            <Card title="Book">
              <div className="space-y-4">
                <div>
                  <span className={labelClass} id="format-label">
                    Book format
                  </span>
                  <Segmented
                    label="Book format"
                    value={quote.bookFormatId}
                    onChange={(bookFormatId) => edit({ bookFormatId })}
                    options={state.catalogue.bookFormats
                      .filter((f) => f.active || f.id === quote.bookFormatId)
                      .map((f) => ({ value: f.id, label: f.code }))}
                  />
                  {format && !format.isCustom && (
                    <p className="text-xs text-on-surface-variant mt-1.5">
                      {format.name} · {format.pageWidthMm} × {format.pageHeightMm} mm · {format.pages} pages
                    </p>
                  )}
                </div>
                {format?.isCustom && (
                  <div className="grid grid-cols-2 gap-4 max-w-md">
                    <NumberField label="Page width" suffix="mm" value={quote.customPageWidthMm} onChange={(v) => edit({ customPageWidthMm: v })} />
                    <NumberField label="Page height" suffix="mm" value={quote.customPageHeightMm} onChange={(v) => edit({ customPageHeightMm: v })} />
                  </div>
                )}
                <NumberField className="max-w-xs" label="Quantity" suffix="books" value={quote.quantity} onChange={(v) => edit({ quantity: Math.floor(v) })} />
              </div>
            </Card>

            <Card title="Swatches">
              <div className="space-y-4">
                <div>
                  <span className={labelClass}>Shape</span>
                  <Segmented
                    label="Swatch shape"
                    value={quote.swatchShapeId}
                    onChange={(swatchShapeId) => {
                      const next = state.catalogue.swatchShapes.find((s) => s.id === swatchShapeId);
                      edit((q) => ({
                        ...q,
                        swatchShapeId,
                        swatchHeightMm: next?.iconKey === 'Circle' ? q.swatchWidthMm : q.swatchHeightMm,
                      }));
                    }}
                    options={state.catalogue.swatchShapes
                      .filter((s) => s.active || s.id === quote.swatchShapeId)
                      .map((s) => ({ value: s.id, label: s.name, icon: <ShapeIcon iconKey={s.iconKey} /> }))}
                  />
                </div>
                {shape?.iconKey === 'Circle' ? (
                  <NumberField
                    className="max-w-xs"
                    label="Diameter"
                    suffix="mm"
                    value={quote.swatchWidthMm}
                    onChange={(v) => edit({ swatchWidthMm: v, swatchHeightMm: v })}
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-4 max-w-md">
                    <NumberField label="Width" suffix="mm" value={quote.swatchWidthMm} onChange={(v) => edit({ swatchWidthMm: v })} />
                    <NumberField label="Height" suffix="mm" value={quote.swatchHeightMm} onChange={(v) => edit({ swatchHeightMm: v })} />
                  </div>
                )}
                <div>
                  <div className="flex items-baseline justify-between text-xs mb-1">
                    <span className={`font-semibold ${overFit ? 'text-error' : 'text-on-surface'}`} data-testid="fit-label">
                      {price.selectedSwatchCount} of {price.bookCapacity} fit
                    </span>
                    <span className="text-on-surface-variant">Each shape is fitted by its bounding box</span>
                  </div>
                  <div
                    className="h-2.5 rounded-full bg-surface-container overflow-hidden"
                    role="meter"
                    aria-label="Swatches chosen out of those that fit"
                    aria-valuemin={0}
                    aria-valuemax={price.bookCapacity}
                    aria-valuenow={price.selectedSwatchCount}
                  >
                    <div className={`h-full rounded-full ${overFit ? 'bg-error' : 'bg-primary-container'}`} style={{ width: `${fitPct}%` }} />
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1">{price.layoutText}</p>
                </div>
              </div>
            </Card>

            <Card title="Fabrics" subtitle={customer ? `${customer.name}'s own fabrics only` : undefined}>
              <div className="space-y-5">
                {fabrics.length === 0 && (
                  <p className="text-sm text-on-surface-variant">
                    This customer has no fabrics yet. Add them on the{' '}
                    <Link href={`/customers/${quote.customerId}`} className="text-primary font-semibold hover:underline">
                      customer page
                    </Link>
                    .
                  </p>
                )}
                {fabrics.map((fabric) => {
                  const type = state.catalogue.fabricTypes.find((t) => t.id === fabric.fabricTypeId);
                  const colourIds = fabric.colours.map((c) => c.id);
                  const chosen = colourIds.filter((c) => quote.selectedColourIds.includes(c)).length;
                  return (
                    <div key={fabric.id} data-testid={`fabric-${fabric.name}`}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                        <div className="text-sm">
                          <span className="font-semibold text-on-surface">{fabric.name}</span>
                          <span className="text-on-surface-variant">
                            {' '}
                            · {type?.name.toLowerCase() ?? fabric.fabricTypeId} ·{' '}
                            {fabric.suppliedBy === 'pike' ? 'supplied by Pike (charged per metre)' : 'supplied by customer'} · {chosen} of{' '}
                            {fabric.colours.length} selected
                            {!fabric.active && ' · archived'}
                          </span>
                        </div>
                        {editable && (
                          <button
                            type="button"
                            onClick={() => setFabricColours(colourIds, chosen < colourIds.length)}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            {chosen < colourIds.length ? 'Select all' : 'Clear'}
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {fabric.colours.map((colour) => {
                          const on = quote.selectedColourIds.includes(colour.id);
                          return (
                            <button
                              key={colour.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() => toggleColour(colour.id)}
                              className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                                on
                                  ? 'border-primary-container bg-secondary-container/60 text-on-surface font-semibold'
                                  : 'border-outline-variant text-on-surface-variant hover:bg-surface-container'
                              }`}
                            >
                              <span className="w-5 h-5 rounded border border-black/10" style={{ backgroundColor: colour.hex }} aria-hidden="true" />
                              {colour.name} <span className="font-mono-code text-[11px] opacity-80">{colour.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                <p className="text-sm font-semibold text-on-surface pt-2 border-t border-outline-variant/60" data-testid="swatch-count">
                  {price.selectedSwatchCount} distinct {price.selectedSwatchCount === 1 ? 'swatch' : 'swatches'} in each book
                </p>
                {price.fabricToSend.length > 0 && (
                  <table className="w-full text-xs">
                    <caption className="text-left text-xs font-semibold text-on-surface-variant mb-1">Fabric needed</caption>
                    <thead>
                      <tr className="text-on-surface-variant border-b border-outline-variant/60">
                        <th className="text-left font-medium py-1">Fabric</th>
                        <th className="text-right font-medium py-1">Colours</th>
                        <th className="text-right font-medium py-1">Per colour</th>
                        <th className="text-right font-medium py-1">Total</th>
                        <th className="text-right font-medium py-1">Who supplies it</th>
                      </tr>
                    </thead>
                    <tbody>
                      {price.fabricToSend.map((f) => (
                        <tr key={f.fabricId} className="border-b border-outline-variant/30">
                          <td className="py-1">{f.fabricName}</td>
                          <td className="py-1 text-right tabular-nums">{f.colours}</td>
                          <td className="py-1 text-right tabular-nums">{formatMetres(f.metresPerColour)}</td>
                          <td className="py-1 text-right tabular-nums">{formatMetres(f.totalMetres)}</td>
                          <td className="py-1 text-right">{f.suppliedBy === 'pike' ? 'Pike (line 8)' : 'Customer sends it'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </Card>

            <Card title="Deliveries">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-on-surface-variant border-b border-outline-variant">
                    <th className="text-left font-semibold py-2">Address</th>
                    <th className="text-left font-semibold py-2">Zone</th>
                    <th className="text-right font-semibold py-2 w-36">Books</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40">
                  {addresses.map((address) => {
                    const zone = state.catalogue.shippingZones.find((z) => z.id === address.zoneId);
                    const books = quote.deliveries.filter((d) => d.addressId === address.id).reduce((s, d) => s + d.books, 0);
                    return (
                      <tr key={address.id}>
                        <td className="py-2">
                          <div className="font-medium">{address.label}</div>
                          <div className="text-xs text-on-surface-variant">
                            {address.city} {address.postcode}
                            {!address.active && ' · archived'}
                          </div>
                        </td>
                        <td className="py-2 text-on-surface-variant">{zone?.name ?? address.zoneId}</td>
                        <td className="py-2">
                          <NumberField hideLabel label={`Books to ${address.label}`} value={books} onChange={(v) => setDeliveryBooks(address.id, Math.floor(v))} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p
                className={`mt-3 text-sm font-semibold flex items-center gap-1.5 ${allocated === quote.quantity ? 'text-success' : 'text-error'}`}
                data-testid="allocated"
              >
                {allocated === quote.quantity && <Check className="w-4 h-4" aria-hidden="true" />}
                {formatNumber(allocated)} of {formatNumber(quote.quantity)} books allocated
              </p>
            </Card>
          </fieldset>
        </div>

        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <PricePanel
            price={price}
            editable={editable}
            listMarkupPct={list?.rates.markupPct ?? null}
            overrideLog={quote.overrideLog}
            onOverride={(key, value) => setPriceOverride(quote.id, key, value)}
            onClearOverrides={() => clearPriceOverrides(quote.id)}
            lockedNote={editable ? undefined : `Saved on ${formatDate(quote.sentAt)} with ${price.priceListName}.`}
          />
          <RuleChecks price={price} />
        </div>
      </div>
    </AppShell>
  );
}
