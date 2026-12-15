'use client';

// Proposed quote (UI sketch screen 3): the document the customer receives. A sent quote shows the
// breakdown saved when it was sent; a draft shows today's price and is marked as a draft.

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ImportExportGroup } from '@/components/ImportExportGroup';
import { exportAsExcel, exportAsJson } from '@/lib/excel-json';
import { addDays, formatDate, formatMetres, formatMoney, formatNumber, formatSignedPct } from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';

const cell = 'py-1.5 px-3';

export default function QuotePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const { state, hydrated, priceOf, userName } = usePikeStore();
  const quote = state.quotes.find((q) => q.id === id);

  if (!hydrated || !quote) {
    return (
      <AppShell headerLeft={<span className="text-sm text-on-surface-variant">{hydrated ? 'Quote not found' : 'Loading…'}</span>} footerText="">
        {hydrated && (
          <Link href="/" className="text-sm text-primary font-semibold hover:underline">
            Back to quotes
          </Link>
        )}
      </AppShell>
    );
  }

  const price = priceOf(quote);
  const customer = state.customers.find((c) => c.id === quote.customerId);
  const format = state.catalogue.bookFormats.find((f) => f.id === quote.bookFormatId);
  const shape = state.catalogue.swatchShapes.find((s) => s.id === quote.swatchShapeId);
  const endUse = state.catalogue.endUses.find((u) => u.id === quote.endUseId);
  const list = state.priceLists.find((l) => l.id === price.priceListId);
  const isDraft = quote.status === 'draft';
  const issued = quote.sentAt ?? state.settings.todayIso;
  const validUntil = quote.validUntil || addDays(issued, state.settings.quoteValidityDays);

  const pageW = format?.isCustom ? quote.customPageWidthMm : format?.pageWidthMm;
  const pageH = format?.isCustom ? quote.customPageHeightMm : format?.pageHeightMm;
  const chosen = customer
    ? customer.fabrics
        .map((f) => ({ fabric: f, colours: f.colours.filter((c) => quote.selectedColourIds.includes(c.id)) }))
        .filter((g) => g.colours.length > 0)
    : [];
  const toSend = price.fabricToSend.filter((f) => f.suppliedBy === 'customer');
  const wastes = new Set(
    toSend.map((f) => {
      const fabric = customer?.fabrics.find((x) => x.id === f.fabricId);
      return list?.fabricTypeCosts.find((c) => c.fabricTypeId === fabric?.fabricTypeId)?.wastePct;
    }),
  );
  const onlyWaste = wastes.size === 1 ? [...wastes][0] : undefined;
  const wasteText = onlyWaste !== undefined ? `${onlyWaste}% for spoilage` : 'an allowance for spoilage';
  const shapeText =
    shape?.iconKey === 'Circle'
      ? `${quote.swatchWidthMm} mm circles`
      : `${quote.swatchWidthMm} × ${quote.swatchHeightMm} mm ${shape?.name.toLowerCase() ?? ''}s`;

  const priceRows: Array<[string, number, string?]> = [
    ['1. Setup', price.setup],
    ['2. Swatch labour', price.labour],
    ['3. Machine time', price.machine],
    ['4. Book materials', price.materials],
    ['5. Assembly', price.assembly],
    ['6. Format charge', price.formatCharge],
    ['7. Shape tooling', price.tooling],
    ['8. Fabric', price.fabricCost, price.pikeSwatchCount === 0 ? '(customer supplies)' : '(supplied by Pike)'],
  ];

  const exportBreakdown = () =>
    exportAsExcel(`${quote.quoteNumber}-rev${quote.revision}`, [
      {
        name: 'price',
        rows: [
          ...priceRows.map(([label, amount]) => ({ Line: label, GBP: amount })),
          { Line: 'Production cost', GBP: price.productionCost },
          { Line: `Lead time ${price.leadTimeBand ?? ''}`, GBP: price.leadTimeCost },
          { Line: 'Rule adjustments', GBP: price.ruleAdjustments },
          { Line: `Markup ${price.markupPct}%`, GBP: price.markupAmount },
          { Line: 'Price before shipping', GBP: price.priceBeforeShipping },
          { Line: 'Shipping and handling', GBP: price.shippingCost },
          { Line: 'Total excl. VAT', GBP: price.totalExclVat },
        ],
      },
      {
        name: 'deliveries',
        rows: price.deliveries.map((d) => ({
          Address: d.label,
          Zone: d.zoneName,
          Books: d.books,
          Shipping: d.shipping,
          Handling: d.handling,
          Total: d.total,
        })),
      },
      {
        name: 'fabric',
        rows: price.fabricToSend.map((f) => ({
          Fabric: f.fabricName,
          Colours: f.colours,
          MetresPerColour: f.metresPerColour,
          TotalMetres: f.totalMetres,
          SuppliedBy: f.suppliedBy,
        })),
      },
    ]);

  return (
    <AppShell
      maxWidthClass="max-w-5xl"
      headerLeft={
        <Link href={`/quotes/${quote.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to quote
        </Link>
      }
      headerRight={
        <>
          <ImportExportGroup
            exportLabel="Export breakdown"
            onExportExcel={exportBreakdown}
            onExportJson={() => exportAsJson(`${quote.quoteNumber}-rev${quote.revision}`, { quote, price })}
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-on-primary bg-primary-container hover:bg-primary"
          >
            <Printer className="w-4 h-4" />
            Print or save as PDF
          </button>
        </>
      }
      footerText={
        isDraft
          ? 'Draft: the price is worked out again every time until the quote is sent.'
          : `Saved when sent on ${formatDate(quote.sentAt)}: this copy never changes.`
      }
    >
      {isDraft && (
        <div className="no-print px-4 py-3 rounded-xl bg-warning-container text-warning text-sm">
          This is a draft, priced today.{' '}
          {price.canSend ? 'Send it from the quote screen to lock the price.' : `It cannot be sent yet: ${price.blockers[0]}`}
        </div>
      )}

      <article className="bg-white text-on-surface rounded-xl border border-outline-variant shadow-sm p-10 space-y-7 text-sm" data-testid="quote-document">
        <div className="flex flex-wrap justify-between gap-6 pb-5 border-b border-outline-variant">
          <div>
            <div className="text-2xl font-bold font-headline text-primary">Pike Textiles</div>
            <div className="text-3xl font-headline font-bold mt-3">
              Quotation{isDraft && <span className="text-warning"> (draft)</span>}
            </div>
          </div>
          <dl className="text-sm grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 self-start">
            <dt className="text-on-surface-variant">Quote</dt>
            <dd className="font-mono-code font-semibold">
              {quote.quoteNumber} rev {quote.revision}
            </dd>
            <dt className="text-on-surface-variant">Date</dt>
            <dd>{formatDate(issued)}</dd>
            <dt className="text-on-surface-variant">Valid until</dt>
            <dd>{formatDate(validUntil)}</dd>
            <dt className="text-on-surface-variant">Prepared by</dt>
            <dd>{userName(quote.createdBy)}</dd>
          </dl>
        </div>

        {customer && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h2 className="text-xs font-semibold text-on-surface-variant mb-1">To</h2>
              <p className="font-semibold">{quote.lockedCustomerName ?? customer.name}</p>
              <p>attn. {customer.contactName}</p>
              <p>
                {customer.billingLine1}
                {customer.billingLine2 && `, ${customer.billingLine2}`}
              </p>
              <p>
                {customer.billingCity} {customer.billingPostcode}, {customer.billingCountry}
              </p>
              {customer.vatNumber && <p className="text-on-surface-variant">VAT {customer.vatNumber}</p>}
            </div>
            <div className="sm:text-right">
              {quote.customerReference && (
                <p>
                  <span className="text-on-surface-variant">Your reference:</span> {quote.customerReference}
                </p>
              )}
              {endUse && (
                <p>
                  <span className="text-on-surface-variant">End use:</span> {endUse.name}
                </p>
              )}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-base font-bold font-headline mb-1.5">The job</h2>
          <p>
            {formatNumber(quote.quantity)} {format ? `${format.name}s` : 'books'}
            {pageW && pageH && format?.isCustom ? ` (${pageW} × ${pageH} mm)` : ''}, {format?.pages} pages each, with{' '}
            {price.selectedSwatchCount} swatches per book, {shapeText}.{' '}
            {chosen.map((g, i) => (
              <span key={g.fabric.id}>
                {i > 0 && (i === chosen.length - 1 ? ' and ' : ', ')}
                {g.fabric.name} in {g.colours.length} {g.colours.length === 1 ? 'colour' : 'colours'} (
                {g.colours.map((c) => c.name).join(', ')})
              </span>
            ))}
            {chosen.length > 0 && '. '}
            Required by {formatDate(quote.dateRequired)}
            {price.leadTimeBand && ` (${price.leadTimeBand}, ${price.workingDaysCount} working days)`}.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold font-headline mb-1.5">Price</h2>
          <table className="w-full max-w-xl">
            <tbody className="divide-y divide-outline-variant/40">
              {priceRows.map(([label, amount, note]) => (
                <tr key={label}>
                  <td className={cell}>
                    {label} {note && <span className="text-on-surface-variant">{note}</span>}
                  </td>
                  <td className={`${cell} text-right tabular-nums`}>{formatMoney(amount)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className={cell}>Production cost</td>
                <td className={`${cell} text-right tabular-nums`}>{formatMoney(price.productionCost)}</td>
              </tr>
              <tr>
                <td className={cell}>
                  Lead time: {price.leadTimeBand ?? 'none'} {formatSignedPct(price.leadTimeSurchargePct)}
                </td>
                <td className={`${cell} text-right tabular-nums`}>{formatMoney(price.leadTimeCost)}</td>
              </tr>
              {price.ruleAdjustments !== 0 && (
                <tr>
                  <td className={cell}>Order adjustments {price.ruleAdjustmentPcts.map(formatSignedPct).join(' × ')}</td>
                  <td className={`${cell} text-right tabular-nums`}>{formatMoney(price.ruleAdjustments)}</td>
                </tr>
              )}
              <tr>
                <td className={cell}>Markup {price.markupPct}%</td>
                <td className={`${cell} text-right tabular-nums`}>{formatMoney(price.markupAmount)}</td>
              </tr>
              <tr className="font-semibold">
                <td className={cell}>Price before shipping</td>
                <td className={`${cell} text-right tabular-nums`}>{formatMoney(price.priceBeforeShipping)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="text-base font-bold font-headline mb-1.5">Delivery schedule</h2>
          <table className="w-full">
            <thead>
              <tr className="text-xs text-on-surface-variant border-b border-outline-variant">
                <th className={`${cell} text-left font-semibold`}>Address</th>
                <th className={`${cell} text-left font-semibold`}>Zone</th>
                <th className={`${cell} text-right font-semibold`}>Books</th>
                <th className={`${cell} text-right font-semibold`}>Shipping</th>
                <th className={`${cell} text-right font-semibold`}>Handling</th>
                <th className={`${cell} text-right font-semibold`}>Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {price.deliveries.map((d) => (
                <tr key={d.addressId}>
                  <td className={cell}>{d.label}</td>
                  <td className={cell}>{d.zoneName}</td>
                  <td className={`${cell} text-right tabular-nums`}>{formatNumber(d.books)}</td>
                  <td className={`${cell} text-right tabular-nums`}>{formatMoney(d.shipping)}</td>
                  <td className={`${cell} text-right tabular-nums`}>{formatMoney(d.handling)}</td>
                  <td className={`${cell} text-right tabular-nums`}>{formatMoney(d.total)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className={cell}>Total</td>
                <td className={cell} />
                <td className={`${cell} text-right tabular-nums`}>{formatNumber(price.deliveredBooks)}</td>
                <td className={`${cell} text-right tabular-nums`}>
                  {formatMoney(price.deliveries.reduce((s, d) => s + d.shipping, 0))}
                </td>
                <td className={`${cell} text-right tabular-nums`}>
                  {formatMoney(price.deliveries.reduce((s, d) => s + d.handling, 0))}
                </td>
                <td className={`${cell} text-right tabular-nums`}>{formatMoney(price.shippingCost)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="rounded-xl bg-secondary-container/50 border border-primary-container/20 px-5 py-4 flex flex-wrap items-baseline justify-between gap-3">
          <span className="text-lg font-bold font-headline">
            Total <span data-testid="document-total">{formatMoney(price.totalExclVat)}</span> excluding VAT
          </span>
          <span className="text-on-surface-variant">{formatMoney(price.perBook)} per book</span>
        </section>

        {toSend.length > 0 && (
          <section>
            <h2 className="text-base font-bold font-headline mb-1.5">Fabric to send</h2>
            <table className="w-full max-w-xl">
              <thead>
                <tr className="text-xs text-on-surface-variant border-b border-outline-variant">
                  <th className={`${cell} text-left font-semibold`}>Fabric</th>
                  <th className={`${cell} text-right font-semibold`}>Colours</th>
                  <th className={`${cell} text-right font-semibold`}>Metres per colour</th>
                  <th className={`${cell} text-right font-semibold`}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {toSend.map((f) => (
                  <tr key={f.fabricId}>
                    <td className={cell}>{f.fabricName}</td>
                    <td className={`${cell} text-right tabular-nums`}>{f.colours}</td>
                    <td className={`${cell} text-right tabular-nums`}>{formatMetres(f.metresPerColour)}</td>
                    <td className={`${cell} text-right tabular-nums`}>{formatMetres(f.totalMetres)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-on-surface-variant mt-1.5">
              Please send each colour as an uncut length. Metres include {wasteText}.
            </p>
          </section>
        )}

        {quote.notes && (
          <section>
            <h2 className="text-base font-bold font-headline mb-1.5">Notes</h2>
            <p className="whitespace-pre-line">{quote.notes}</p>
          </section>
        )}

        <div className="pt-4 border-t border-outline-variant text-xs text-on-surface-variant">
          Prices exclude VAT. Payment within {customer?.paymentTermsDays ?? 30} days. Priced with {price.priceListName}. This
          quote is valid until {formatDate(validUntil)}.
        </div>
      </article>
    </AppShell>
  );
}
