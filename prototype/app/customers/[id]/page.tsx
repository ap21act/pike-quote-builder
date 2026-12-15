'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Archive, ChevronRight, Info, MapPin, Pencil, Plus, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { formatDate, formatMoney } from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';
import type {
  Customer,
  CustomerAddress,
  CustomerFabric,
  CustomerType,
  FabricType,
  Quote,
  QuoteStatus,
  ShippingZoneConfig,
} from '@/lib/pike-types';

// ---------------------------------------------------------------- Shared bits

const TYPE_LABELS: Record<CustomerType, string> = {
  furniture_maker: 'Furniture maker',
  fabric_brand: 'Fabric brand',
  retailer: 'Retailer',
};

const STATUS_BADGE: Record<QuoteStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-surface-container-high text-on-surface-variant' },
  sent: { label: 'Sent', className: 'bg-secondary-container text-primary' },
  accepted: { label: 'Accepted', className: 'bg-success-container text-success' },
  declined: { label: 'Declined', className: 'bg-error-container text-on-error-container' },
  expired: { label: 'Expired', className: 'bg-warning-container text-warning' },
  superseded: { label: 'Superseded', className: 'bg-surface-container text-text-muted' },
};

type TabKey = 'details' | 'addresses' | 'fabrics' | 'quotes';
const TAB_ORDER: TabKey[] = ['details', 'addresses', 'fabrics', 'quotes'];

type CustomerDraft = Omit<Customer, 'id' | 'fabrics' | 'addresses' | 'active'>;

const inputClass =
  'w-full px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container';
const labelClass = 'block text-xs font-medium text-on-surface-variant mb-1.5';
const cardClass = 'bg-surface-container-lowest border border-outline-variant rounded-xl p-6';
const btnPrimary =
  'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-on-primary hover:bg-primary-container transition-colors duration-150 whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed';
const btnSecondary =
  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-on-surface bg-surface-container-low border border-outline-variant hover:bg-surface-container transition-colors whitespace-nowrap';
const btnCancel =
  'px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-medium text-on-surface hover:bg-surface-container transition-colors';
const chipActive =
  'inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-secondary-container text-primary whitespace-nowrap';
const chipArchived =
  'inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-surface-container-high text-on-surface-variant whitespace-nowrap';
const linkButton =
  'text-sm font-medium text-primary hover:text-primary-container underline underline-offset-4 whitespace-nowrap';

const FOOTER = 'Fabrics and addresses are archived, never deleted, so old quotes still make sense.';

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Newest first: by date created, then quote number, then revision. */
function sortNewestFirst(quotes: Quote[]): Quote[] {
  return [...quotes].sort(
    (a, b) =>
      b.dateCreated.localeCompare(a.dateCreated) ||
      b.quoteNumber.localeCompare(a.quoteNumber) ||
      b.revision - a.revision,
  );
}

function billingAddress(c: Customer): string {
  const town = [c.billingCity, c.billingPostcode].filter(Boolean).join(' ');
  const parts = [c.billingLine1, c.billingLine2, town].filter(Boolean);
  if (c.billingCountry && c.billingCountry !== 'United Kingdom') parts.push(c.billingCountry);
  return parts.join(', ');
}

/** The letters at the start of a postcode, e.g. 'IV' for 'IV1 1QX'. */
function postcodeArea(postcode: string): string {
  return postcode.replace(/\s+/g, '').toUpperCase().match(/^[A-Z]+/)?.[0] ?? '';
}

const UK_POSTCODE = /^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/;

/** 'ls14ab' → 'LS1 4AB', or null when it is not a full UK postcode. */
function normalisePostcode(value: string): string | null {
  const compact = value.replace(/\s+/g, '').toUpperCase();
  if (!UK_POSTCODE.test(compact)) return null;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

interface ZoneSuggestion {
  area: string;
  zone: ShippingZoneConfig | undefined;
  /** True when a zone lists the area; false when the default zone is used instead. */
  listed: boolean;
}

function suggestZone(postcode: string, zones: ShippingZoneConfig[]): ZoneSuggestion {
  const active = zones.filter((z) => z.active);
  const area = postcodeArea(postcode);
  const listed = area ? active.find((z) => z.postcodeAreas.some((a) => a.toUpperCase() === area)) : undefined;
  if (listed) return { area, zone: listed, listed: true };
  return { area, zone: active.find((z) => z.isDefault) ?? active[0], listed: false };
}

const HEX = /^#[0-9a-f]{6}$/i;

// ---------------------------------------------------------------- Page

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const { state, hydrated } = usePikeStore();
  const customer = state.customers.find((c) => c.id === params.id);

  if (!hydrated || !customer) {
    return (
      <AppShell headerLeft={<Breadcrumb name={hydrated ? 'Not found' : ''} />} footerText={FOOTER} maxWidthClass="max-w-5xl">
        {!hydrated ? (
          <p className="text-sm text-on-surface-variant">Loading…</p>
        ) : (
          <section className={cardClass}>
            <h1 className="text-lg font-bold font-headline text-on-surface">Customer not found</h1>
            <p className="text-sm text-on-surface-variant mt-1">
              There is no customer with this link. It may have been added in another browser.
            </p>
            <Link href="/customers" className={`${linkButton} inline-block mt-4`}>
              Back to customers
            </Link>
          </section>
        )}
      </AppShell>
    );
  }

  return <CustomerView key={customer.id} customer={customer} />;
}

function Breadcrumb({ name }: { name: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
      <Link href="/customers" className="text-on-surface-variant hover:text-on-surface transition-colors">
        Customers
      </Link>
      {name && (
        <>
          <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
          <span aria-current="page" className="font-medium text-on-surface truncate">
            {name}
          </span>
        </>
      )}
    </nav>
  );
}

function CustomerView({ customer }: { customer: Customer }) {
  const router = useRouter();
  const { state, createQuote, pushToast } = usePikeStore();
  const [tab, setTab] = useState<TabKey>('details');
  const [editing, setEditing] = useState(false);
  const baseId = useId();

  const quotes = useMemo(
    () => sortNewestFirst(state.quotes.filter((q) => q.customerId === customer.id)),
    [state.quotes, customer.id],
  );

  const tabLabels: Record<TabKey, string> = {
    details: 'Details',
    addresses: `Delivery addresses (${customer.addresses.length})`,
    fabrics: `Fabrics (${customer.fabrics.length})`,
    quotes: `Quotes (${quotes.length})`,
  };

  const tabId = (key: TabKey) => `${baseId}-tab-${key}`;
  const panelId = `${baseId}-panel`;

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const i = TAB_ORDER.indexOf(tab);
    let next: number | null = null;
    if (e.key === 'ArrowRight') next = (i + 1) % TAB_ORDER.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TAB_ORDER.length - 1;
    if (next === null) return;
    e.preventDefault();
    setTab(TAB_ORDER[next]);
    document.getElementById(tabId(TAB_ORDER[next]))?.focus();
  };

  const handleNewQuote = () => {
    const quote = createQuote(customer.id);
    pushToast(`Started draft ${quote.quoteNumber} for ${customer.name}.`, 'success');
    router.push(`/quotes/${quote.id}`);
  };

  return (
    <AppShell headerLeft={<Breadcrumb name={customer.name} />} footerText={FOOTER} maxWidthClass="max-w-5xl">
      <HeaderCard customer={customer} editing={editing} onEdit={() => setEditing(true)} onDone={() => setEditing(false)} />

      <div
        role="tablist"
        aria-label="Customer sections"
        onKeyDown={onTabKeyDown}
        className="border-b border-outline-variant flex items-center gap-6 overflow-x-auto"
      >
        {TAB_ORDER.map((key) => {
          const selected = tab === key;
          return (
            <button
              key={key}
              id={tabId(key)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={selected ? panelId : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(key)}
              className={`pb-3 -mb-px text-sm border-b-2 whitespace-nowrap transition-colors duration-150 ${
                selected
                  ? 'font-semibold text-primary border-primary'
                  : 'font-medium text-on-surface-variant hover:text-on-surface border-transparent'
              }`}
            >
              {tabLabels[key]}
            </button>
          );
        })}
      </div>

      <div id={panelId} role="tabpanel" aria-labelledby={tabId(tab)} className="space-y-6">
        {tab === 'details' && <DetailsTab customer={customer} quotes={quotes} onShowTab={setTab} />}
        {tab === 'addresses' && <AddressesTab customer={customer} />}
        {tab === 'fabrics' && <FabricsTab customer={customer} />}
        {tab === 'quotes' && <QuotesTab customer={customer} quotes={quotes} onNewQuote={handleNewQuote} />}
      </div>
    </AppShell>
  );
}

// ---------------------------------------------------------------- Header card

function HeaderCard({
  customer,
  editing,
  onEdit,
  onDone,
}: {
  customer: Customer;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
}) {
  const contact = [customer.contactName, customer.contactEmail, customer.contactPhone].filter(Boolean);
  const billing = billingAddress(customer);

  if (editing) {
    return (
      <section className={cardClass} aria-label={`Edit ${customer.name}`}>
        <h1 className="text-lg font-bold font-headline text-on-surface mb-4">Edit {customer.name}</h1>
        <CustomerEditForm customer={customer} onDone={onDone} />
      </section>
    );
  }

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h1 className="text-2xl font-bold font-headline text-on-surface">{customer.name}</h1>
            <span className={chipActive}>{TYPE_LABELS[customer.type]}</span>
            {!customer.active && <span className={chipArchived}>Archived</span>}
          </div>
          <div className="flex flex-col gap-1 text-sm text-on-surface-variant">
            <p>{contact.length > 0 ? `Contact ${contact.join(' · ')}` : 'No contact details yet.'}</p>
            <p>
              {billing ? `Billing: ${billing}.` : 'No billing address yet.'} Payment terms:{' '}
              {plural(customer.paymentTermsDays, 'day')}.
            </p>
            <p>
              VAT number:{' '}
              {customer.vatNumber ? (
                <span className="font-mono-code text-on-surface">{customer.vatNumber}</span>
              ) : (
                'not given'
              )}
            </p>
            {customer.notes && <p>Notes: {customer.notes}</p>}
          </div>
        </div>
        <button type="button" onClick={onEdit} className={btnSecondary}>
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          Edit details
        </button>
      </div>
    </section>
  );
}

function CustomerEditForm({ customer, onDone }: { customer: Customer; onDone: () => void }) {
  const { updateCustomer, pushToast } = usePikeStore();
  const [draft, setDraft] = useState<CustomerDraft>(() => ({
    name: customer.name,
    type: customer.type,
    vatNumber: customer.vatNumber,
    contactName: customer.contactName,
    contactEmail: customer.contactEmail,
    contactPhone: customer.contactPhone,
    billingLine1: customer.billingLine1,
    billingLine2: customer.billingLine2,
    billingCity: customer.billingCity,
    billingPostcode: customer.billingPostcode,
    billingCountry: customer.billingCountry,
    paymentTermsDays: customer.paymentTermsDays,
    notes: customer.notes,
  }));
  const [termsText, setTermsText] = useState(String(customer.paymentTermsDays));
  const [error, setError] = useState('');
  const id = useId();
  const set = <K extends keyof CustomerDraft>(key: K, value: CustomerDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setError('Enter the company name.');
      return;
    }
    const terms = Number(termsText);
    if (termsText.trim() === '' || !Number.isInteger(terms) || terms < 0) {
      setError('Payment terms must be a whole number of days, 0 or more.');
      return;
    }
    updateCustomer(customer.id, (prev) => ({
      ...prev,
      name,
      type: draft.type,
      vatNumber: draft.vatNumber.trim().toUpperCase(),
      contactName: draft.contactName.trim(),
      contactEmail: draft.contactEmail.trim(),
      contactPhone: draft.contactPhone.trim(),
      billingLine1: draft.billingLine1.trim(),
      billingLine2: draft.billingLine2.trim(),
      billingCity: draft.billingCity.trim(),
      billingPostcode: draft.billingPostcode.trim().toUpperCase(),
      billingCountry: draft.billingCountry.trim(),
      paymentTermsDays: terms,
      notes: draft.notes.trim(),
    }));
    pushToast(`${name}: details saved.`, 'success');
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-name`} className={labelClass}>
            Company name
          </label>
          <input
            id={`${id}-name`}
            type="text"
            required
            autoFocus
            value={draft.name}
            onChange={(e) => set('name', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-type`} className={labelClass}>
            Customer type
          </label>
          <select
            id={`${id}-type`}
            value={draft.type}
            onChange={(e) => set('type', e.target.value as CustomerType)}
            className={inputClass}
          >
            {(Object.keys(TYPE_LABELS) as CustomerType[]).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor={`${id}-contact`} className={labelClass}>
            Contact name
          </label>
          <input
            id={`${id}-contact`}
            type="text"
            value={draft.contactName}
            onChange={(e) => set('contactName', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={labelClass}>
            Email
          </label>
          <input
            id={`${id}-email`}
            type="email"
            value={draft.contactEmail}
            onChange={(e) => set('contactEmail', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className={labelClass}>
            Phone
          </label>
          <input
            id={`${id}-phone`}
            type="tel"
            value={draft.contactPhone}
            onChange={(e) => set('contactPhone', e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <fieldset className="space-y-4">
        <legend className="text-xs font-semibold text-on-surface mb-2">Billing address</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${id}-line1`} className={labelClass}>
              Address line 1
            </label>
            <input
              id={`${id}-line1`}
              type="text"
              value={draft.billingLine1}
              onChange={(e) => set('billingLine1', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={`${id}-line2`} className={labelClass}>
              Address line 2 (optional)
            </label>
            <input
              id={`${id}-line2`}
              type="text"
              value={draft.billingLine2}
              onChange={(e) => set('billingLine2', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor={`${id}-city`} className={labelClass}>
              Town or city
            </label>
            <input
              id={`${id}-city`}
              type="text"
              value={draft.billingCity}
              onChange={(e) => set('billingCity', e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor={`${id}-postcode`} className={labelClass}>
              Postcode
            </label>
            <input
              id={`${id}-postcode`}
              type="text"
              value={draft.billingPostcode}
              onChange={(e) => set('billingPostcode', e.target.value)}
              className={`${inputClass} uppercase`}
            />
          </div>
          <div>
            <label htmlFor={`${id}-country`} className={labelClass}>
              Country
            </label>
            <input
              id={`${id}-country`}
              type="text"
              value={draft.billingCountry}
              onChange={(e) => set('billingCountry', e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-vat`} className={labelClass}>
            VAT number
          </label>
          <input
            id={`${id}-vat`}
            type="text"
            value={draft.vatNumber}
            onChange={(e) => set('vatNumber', e.target.value)}
            className={`${inputClass} font-mono-code`}
          />
        </div>
        <div>
          <label htmlFor={`${id}-terms`} className={labelClass}>
            Payment terms (days)
          </label>
          <input
            id={`${id}-terms`}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={termsText}
            onChange={(e) => setTermsText(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-notes`} className={labelClass}>
          Notes
        </label>
        <textarea
          id={`${id}-notes`}
          rows={2}
          value={draft.notes}
          onChange={(e) => set('notes', e.target.value)}
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-outline-variant/60">
        <button type="button" onClick={onDone} className={btnCancel}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary}>
          Save details
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- Details tab

function DetailsTab({
  customer,
  quotes,
  onShowTab,
}: {
  customer: Customer;
  quotes: Quote[];
  onShowTab: (tab: TabKey) => void;
}) {
  const { state, updateCustomer, pushToast } = usePikeStore();
  const zones = state.catalogue.shippingZones;
  const zoneName = (id: string) => zones.find((z) => z.id === id)?.name ?? 'unknown zone';

  const activeAddresses = customer.addresses.filter((a) => a.active);
  const defaultAddress = activeAddresses.find((a) => a.isDefault);
  const byZone = new Map<string, number>();
  for (const a of activeAddresses) byZone.set(zoneName(a.zoneId), (byZone.get(zoneName(a.zoneId)) ?? 0) + 1);
  const zoneSummary = [...byZone.entries()].map(([name, n]) => `${n} ${name}`).join(', ');
  const archivedAddresses = customer.addresses.length - activeAddresses.length;

  const activeFabrics = customer.fabrics.filter((f) => f.active);
  const colourCount = activeFabrics.reduce((sum, f) => sum + f.colours.length, 0);
  const pikeSupplied = activeFabrics.filter((f) => f.suppliedBy === 'pike').length;
  const archivedFabrics = customer.fabrics.length - activeFabrics.length;

  const latest = quotes[0];

  const toggleCustomer = () => {
    updateCustomer(customer.id, (prev) => ({ ...prev, active: !prev.active }));
    pushToast(
      customer.active ? `${customer.name} archived. Their old quotes are unchanged.` : `${customer.name} restored.`,
      customer.active ? 'info' : 'success',
    );
  };

  return (
    <>
      <section className={cardClass}>
        <h2 className="text-lg font-bold font-headline text-on-surface mb-4">At a glance</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
          <div>
            <dt className="text-xs font-medium text-on-surface-variant mb-1">Default delivery address</dt>
            <dd className="text-on-surface">
              {defaultAddress ? (
                <>
                  {defaultAddress.label}: {defaultAddress.line1}, {defaultAddress.city} {defaultAddress.postcode} ·{' '}
                  {zoneName(defaultAddress.zoneId)}
                </>
              ) : (
                <>
                  {activeAddresses.length === 0 ? 'None yet.' : 'None set.'}{' '}
                  <button type="button" onClick={() => onShowTab('addresses')} className={linkButton}>
                    {activeAddresses.length === 0 ? 'Add one' : 'Choose one'}
                  </button>
                </>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-on-surface-variant mb-1">Delivery addresses</dt>
            <dd className="text-on-surface">
              {customer.addresses.length === 0
                ? 'None yet'
                : activeAddresses.length === 0
                  ? 'No active addresses'
                  : `${activeAddresses.length} active (${zoneSummary})`}
              {archivedAddresses > 0 && `, ${archivedAddresses} archived`}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-on-surface-variant mb-1">Fabrics</dt>
            <dd className="text-on-surface">
              {customer.fabrics.length === 0
                ? 'None yet'
                : activeFabrics.length === 0
                  ? 'No active fabrics'
                : `${plural(activeFabrics.length, 'active fabric')} with ${plural(colourCount, 'colour')}`}
              {pikeSupplied > 0 && `; ${pikeSupplied} supplied by Pike`}
              {archivedFabrics > 0 && `; ${archivedFabrics} archived`}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-on-surface-variant mb-1">Quotes</dt>
            <dd className="text-on-surface">
              {latest ? (
                <>
                  {plural(quotes.length, 'quote')}. Latest:{' '}
                  <Link href={`/quotes/${latest.id}`} className="font-mono-code text-primary hover:underline">
                    {latest.quoteNumber}
                  </Link>{' '}
                  rev {latest.revision}{' '}
                  <span
                    className={`ml-1 px-2 py-0.5 rounded-lg text-xs font-medium ${STATUS_BADGE[latest.status].className}`}
                  >
                    {STATUS_BADGE[latest.status].label}
                  </span>
                </>
              ) : (
                'No quotes yet'
              )}
            </dd>
          </div>
        </dl>
      </section>

      <section className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1.5">
              <h2 className="text-lg font-bold font-headline text-on-surface">Customer status</h2>
              <span className={customer.active ? chipActive : chipArchived}>
                {customer.active ? 'Active' : 'Archived'}
              </span>
            </div>
            <p className="text-sm text-on-surface-variant max-w-2xl">
              {customer.active
                ? 'Archive a customer you no longer quote for. They are kept, not deleted, so their old quotes still make sense.'
                : 'This customer is archived. Their old quotes are unchanged. Restore them to start a new quote.'}
            </p>
          </div>
          <button type="button" onClick={toggleCustomer} className={btnSecondary}>
            {customer.active ? (
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {customer.active ? 'Archive customer' : 'Restore customer'}
          </button>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------- Delivery addresses tab

function AddressesTab({ customer }: { customer: Customer }) {
  const { state, updateCustomer, updateAddress, pushToast } = usePikeStore();
  const [addOpen, setAddOpen] = useState(false);
  const zones = state.catalogue.shippingZones;

  const addresses = useMemo(
    () =>
      [...customer.addresses].sort(
        (a, b) => Number(b.active) - Number(a.active) || Number(!!b.isDefault) - Number(!!a.isDefault),
      ),
    [customer.addresses],
  );

  const setDefault = (address: CustomerAddress) => {
    updateCustomer(customer.id, (prev) => ({
      ...prev,
      addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === address.id })),
    }));
    pushToast(`${address.label} is now the default delivery address.`, 'success');
  };

  const toggleAddress = (address: CustomerAddress) => {
    if (address.active) {
      updateAddress(customer.id, address.id, (prev) => ({ ...prev, active: false, isDefault: false }));
      pushToast(
        address.isDefault
          ? `${address.label} archived. It was the default address, so choose a new default.`
          : `${address.label} archived. Old quotes still show it.`,
        address.isDefault ? 'warning' : 'info',
      );
    } else {
      updateAddress(customer.id, address.id, (prev) => ({ ...prev, active: true }));
      pushToast(`${address.label} restored.`, 'success');
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-on-surface-variant max-w-2xl">
          Books are sent to these addresses. Each address is in a shipping zone, which sets its shipping rate in the
          price list.
        </p>
        <button type="button" onClick={() => setAddOpen(true)} className={btnPrimary}>
          <MapPin className="w-4 h-4" aria-hidden="true" />
          Add address
        </button>
      </div>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <caption className="sr-only">Delivery addresses for {customer.name}</caption>
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs font-semibold text-on-surface-variant">
                <th scope="col" className="py-3 pl-5 pr-3">
                  Label
                </th>
                <th scope="col" className="py-3 px-3">
                  Address
                </th>
                <th scope="col" className="py-3 px-3">
                  Postcode
                </th>
                <th scope="col" className="py-3 px-3">
                  Zone
                </th>
                <th scope="col" className="py-3 px-3">
                  Default
                </th>
                <th scope="col" className="py-3 px-3">
                  Status
                </th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {addresses.map((a) => {
                const zone = zones.find((z) => z.id === a.zoneId);
                return (
                  <tr key={a.id} className={a.active ? '' : 'text-on-surface-variant'}>
                    <td className="py-3 pl-5 pr-3 font-semibold text-on-surface">{a.label}</td>
                    <td className="py-3 px-3">
                      <div>{[a.line1, a.line2].filter(Boolean).join(', ')}</div>
                      <div className="text-xs text-on-surface-variant">{a.city}</div>
                    </td>
                    <td className="py-3 px-3 font-mono-code whitespace-nowrap">{a.postcode}</td>
                    <td className="py-3 px-3">
                      {zone ? (
                        <span className={zone.isDefault ? '' : 'font-medium text-warning'}>{zone.name}</span>
                      ) : (
                        <span className="text-error">Unknown zone</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {a.isDefault ? (
                        <span className={chipActive}>Default</span>
                      ) : a.active ? (
                        <button
                          type="button"
                          onClick={() => setDefault(a)}
                          aria-label={`Make ${a.label} the default address`}
                          className="text-xs font-semibold text-primary-container hover:text-primary whitespace-nowrap"
                        >
                          Make default
                        </button>
                      ) : (
                        <span aria-label="Not default">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className={a.active ? chipActive : chipArchived}>{a.active ? 'Active' : 'Archived'}</span>
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleAddress(a)}
                        aria-label={`${a.active ? 'Archive' : 'Restore'} ${a.label}`}
                        className="text-xs font-medium text-on-surface-variant hover:text-on-surface whitespace-nowrap"
                      >
                        {a.active ? 'Archive' : 'Restore'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {addresses.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-on-surface-variant">
                    No delivery addresses yet. Add one before quoting, so shipping can be priced.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add delivery address"
        subtitle={`For ${customer.name}. UK addresses only.`}
      >
        {addOpen && <AddAddressForm customer={customer} onDone={() => setAddOpen(false)} />}
      </Modal>
    </>
  );
}

function AddAddressForm({ customer, onDone }: { customer: Customer; onDone: () => void }) {
  const { state, addAddress, updateCustomer, pushToast } = usePikeStore();
  const zones = state.catalogue.shippingZones;
  const activeZones = zones.filter((z) => z.active);
  const hasDefault = customer.addresses.some((a) => a.active && a.isDefault);

  const [label, setLabel] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [postcode, setPostcode] = useState('');
  /** The zone the user picked, or null to follow the suggestion from the postcode. */
  const [zoneChoice, setZoneChoice] = useState<string | null>(null);
  const [makeDefault, setMakeDefault] = useState(!hasDefault);
  const [error, setError] = useState('');
  const id = useId();

  const suggestion = suggestZone(postcode, zones);
  const zoneId = zoneChoice ?? suggestion.zone?.id ?? '';
  const changedFromSuggestion = zoneChoice !== null && zoneChoice !== suggestion.zone?.id;

  let hint: string;
  if (!suggestion.zone) hint = 'There are no active shipping zones. An admin must add one in the catalogue.';
  else if (!suggestion.area) hint = 'Type the postcode and the zone is suggested from it.';
  else if (suggestion.listed) hint = `Suggested from postcode area ${suggestion.area}: ${suggestion.zone.name}.`;
  else hint = `No zone lists postcode area ${suggestion.area}, so the default zone, ${suggestion.zone.name}, is suggested.`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalised = normalisePostcode(postcode);
    if (!label.trim()) return setError('Enter a label, such as "Leeds showroom".');
    if (!line1.trim()) return setError('Enter the first line of the address.');
    if (!city.trim()) return setError('Enter the town or city.');
    if (!normalised) return setError('Enter a full UK postcode, such as LS1 4AB.');
    const zone = activeZones.find((z) => z.id === zoneId);
    if (!zone) return setError('Choose a shipping zone.');

    const created = addAddress(customer.id, {
      label: label.trim(),
      line1: line1.trim(),
      line2: line2.trim(),
      city: city.trim(),
      postcode: normalised,
      zoneId: zone.id,
      isDefault: makeDefault,
      active: true,
    });
    if (makeDefault) {
      updateCustomer(customer.id, (prev) => ({
        ...prev,
        addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === created.id })),
      }));
    }
    pushToast(`${created.label} added (${zone.name}${makeDefault ? ', default' : ''}).`, 'success');
    onDone();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
      <div>
        <label htmlFor={`${id}-label`} className={labelClass}>
          Label
        </label>
        <input
          id={`${id}-label`}
          type="text"
          required
          autoFocus
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Leeds showroom"
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-line1`} className={labelClass}>
            Address line 1
          </label>
          <input
            id={`${id}-line1`}
            type="text"
            required
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-line2`} className={labelClass}>
            Address line 2 (optional)
          </label>
          <input
            id={`${id}-line2`}
            type="text"
            value={line2}
            onChange={(e) => setLine2(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-city`} className={labelClass}>
            Town or city
          </label>
          <input
            id={`${id}-city`}
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-postcode`} className={labelClass}>
            Postcode
          </label>
          <input
            id={`${id}-postcode`}
            type="text"
            required
            autoComplete="postal-code"
            value={postcode}
            onChange={(e) => setPostcode(e.target.value)}
            placeholder="e.g. LS1 4AB"
            className={`${inputClass} font-mono-code uppercase`}
          />
        </div>
      </div>

      <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/70 space-y-2">
        <label htmlFor={`${id}-zone`} className={labelClass}>
          Shipping zone
        </label>
        <select
          id={`${id}-zone`}
          value={zoneId}
          onChange={(e) => setZoneChoice(e.target.value)}
          aria-describedby={`${id}-zone-hint`}
          className={inputClass}
        >
          {activeZones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
        <p id={`${id}-zone-hint`} className="text-xs text-on-surface-variant" aria-live="polite">
          {hint}
          {changedFromSuggestion && suggestion.zone && (
            <>
              {' '}
              You chose a different zone.{' '}
              <button
                type="button"
                onClick={() => setZoneChoice(null)}
                className="font-semibold text-primary underline underline-offset-2"
              >
                Use {suggestion.zone.name}
              </button>
            </>
          )}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <input
          id={`${id}-default`}
          type="checkbox"
          checked={makeDefault}
          onChange={(e) => setMakeDefault(e.target.checked)}
          className="rounded border-outline-variant text-primary-container focus:ring-primary-container"
        />
        <label htmlFor={`${id}-default`} className="text-sm text-on-surface">
          Make this the default delivery address
        </label>
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-outline-variant/60">
        <button type="button" onClick={onDone} className={btnCancel}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary}>
          Add address
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- Fabrics tab

function FabricsTab({ customer }: { customer: Customer }) {
  const { state, updateFabric, pushToast } = usePikeStore();
  const [addFabricOpen, setAddFabricOpen] = useState(false);
  const [colourFabricId, setColourFabricId] = useState<string | null>(null);
  const fabricTypes = state.catalogue.fabricTypes;

  const fabrics = useMemo(
    () => [...customer.fabrics].sort((a, b) => Number(b.active) - Number(a.active)),
    [customer.fabrics],
  );
  const colourFabric = customer.fabrics.find((f) => f.id === colourFabricId);

  const toggleFabric = (fabric: CustomerFabric) => {
    updateFabric(customer.id, fabric.id, (prev) => ({ ...prev, active: !prev.active }));
    pushToast(
      fabric.active ? `${fabric.name} archived. Old quotes still show it.` : `${fabric.name} restored.`,
      fabric.active ? 'info' : 'success',
    );
  };

  return (
    <>
      <div className="bg-secondary-container/60 border border-outline-variant rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-sm text-on-surface leading-relaxed">
          These fabrics belong to {customer.name} only. Another customer&apos;s fabric with the same name is a separate
          record. Fabrics are archived, never deleted, so old quotes still make sense.
        </p>
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={() => setAddFabricOpen(true)} className={btnPrimary}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add fabric
        </button>
      </div>

      {fabrics.length === 0 ? (
        <section className={`${cardClass} text-center text-sm text-on-surface-variant`}>
          No fabrics yet. Use &ldquo;Add fabric&rdquo; to add this customer&apos;s first fabric.
        </section>
      ) : (
        <div className="flex flex-col gap-6">
          {fabrics.map((fabric) => (
            <FabricCard
              key={fabric.id}
              fabric={fabric}
              fabricType={fabricTypes.find((t) => t.id === fabric.fabricTypeId)}
              onAddColour={() => setColourFabricId(fabric.id)}
              onToggle={() => toggleFabric(fabric)}
            />
          ))}
        </div>
      )}

      <Modal
        open={addFabricOpen}
        onClose={() => setAddFabricOpen(false)}
        title="Add fabric"
        subtitle={`For ${customer.name} only.`}
      >
        {addFabricOpen && (
          <AddFabricForm
            customer={customer}
            fabricTypes={fabricTypes}
            onCancel={() => setAddFabricOpen(false)}
            onAdded={(fabricId) => {
              setAddFabricOpen(false);
              setColourFabricId(fabricId);
            }}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(colourFabric)}
        onClose={() => setColourFabricId(null)}
        title={`Add colour to ${colourFabric?.name ?? 'fabric'}`}
        subtitle="Each colour is one swatch the customer can choose for a book."
      >
        {colourFabric && (
          <AddColourForm
            key={colourFabric.id}
            customerId={customer.id}
            fabric={colourFabric}
            onDone={() => setColourFabricId(null)}
          />
        )}
      </Modal>
    </>
  );
}

function FabricCard({
  fabric,
  fabricType,
  onAddColour,
  onToggle,
}: {
  fabric: CustomerFabric;
  fabricType: FabricType | undefined;
  onAddColour: () => void;
  onToggle: () => void;
}) {
  const typeName = (fabricType?.name ?? fabric.fabricTypeId).toLowerCase();

  return (
    <article
      className={`border border-outline-variant rounded-xl p-6 ${
        fabric.active ? 'bg-surface-container-lowest' : 'bg-surface-container-low'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-1.5">
            <h2 className="text-lg font-bold font-headline text-on-surface">{fabric.name}</h2>
            <span className={fabric.active ? chipActive : chipArchived}>{fabric.active ? 'Active' : 'Archived'}</span>
          </div>
          <p className="text-sm text-on-surface-variant">
            Fabric type: {typeName}
            {!fabricType && ' (not in the catalogue)'}
            {fabricType && !fabricType.active && ' (archived type)'} · Roll width: {fabric.rollWidthCm} cm · Supplied
            by: {fabric.suppliedBy === 'pike' ? 'Pike' : 'customer'}
          </p>
          {fabric.suppliedBy === 'pike' && (
            <p className="text-xs text-on-surface-variant mt-1">
              charged per metre at the {typeName} price in the price list
            </p>
          )}
        </div>
        <div className="flex items-center gap-4">
          {fabric.active && (
            <button type="button" onClick={onAddColour} className={linkButton}>
              Add colour<span className="sr-only"> to {fabric.name}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-on-surface whitespace-nowrap"
          >
            {fabric.active ? (
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {fabric.active ? 'Archive' : 'Restore'}
            <span className="sr-only"> {fabric.name}</span>
          </button>
        </div>
      </div>

      {fabric.colours.length > 0 ? (
        <ul
          aria-label={`Colours of ${fabric.name}`}
          className={`grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-outline-variant/50 ${
            fabric.active ? '' : 'opacity-70'
          }`}
        >
          {fabric.colours.map((colour) => (
            <li key={colour.id} className="flex items-center gap-2.5 p-2 rounded-lg bg-surface-container-low">
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded border border-outline-variant/70 shrink-0"
                style={{ backgroundColor: colour.hex }}
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-on-surface truncate">{colour.name}</p>
                <p className="text-xs text-on-surface-variant font-mono-code">{colour.code}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pt-4 border-t border-outline-variant/50 text-sm text-on-surface-variant">
          No colours yet.{fabric.active && ' Add at least one so this fabric can go in a book.'}
        </p>
      )}
    </article>
  );
}

function AddFabricForm({
  customer,
  fabricTypes,
  onCancel,
  onAdded,
}: {
  customer: Customer;
  fabricTypes: FabricType[];
  onCancel: () => void;
  onAdded: (fabricId: string) => void;
}) {
  const { addFabric, pushToast } = usePikeStore();
  const activeTypes = fabricTypes.filter((t) => t.active);
  const [name, setName] = useState('');
  const [fabricTypeId, setFabricTypeId] = useState(activeTypes[0]?.id ?? '');
  const [rollWidthText, setRollWidthText] = useState('140');
  const [suppliedBy, setSuppliedBy] = useState<CustomerFabric['suppliedBy']>('customer');
  const [error, setError] = useState('');
  const id = useId();
  const typeName = (activeTypes.find((t) => t.id === fabricTypeId)?.name ?? 'fabric type').toLowerCase();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError('Enter the fabric name.');
    const existing = customer.fabrics.find((f) => f.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      return setError(
        existing.active
          ? `${customer.name} already has a fabric called ${existing.name}.`
          : `${customer.name} already has an archived fabric called ${existing.name}. Restore it instead.`,
      );
    }
    if (!activeTypes.some((t) => t.id === fabricTypeId)) return setError('Choose a fabric type.');
    const width = Number(rollWidthText);
    if (rollWidthText.trim() === '' || !Number.isFinite(width) || width <= 0) {
      return setError('Roll width must be a number of centimetres above 0.');
    }
    const created = addFabric(customer.id, {
      name: trimmed,
      fabricTypeId,
      rollWidthCm: width,
      suppliedBy,
      active: true,
    });
    pushToast(`${created.name} added. Now add its colours.`, 'success');
    onAdded(created.id);
  };

  if (activeTypes.length === 0) {
    return (
      <div className="p-6 space-y-4">
        <p className="text-sm text-on-surface">
          There are no fabric types in the catalogue yet. An admin must add one before fabrics can be added.
        </p>
        <div className="flex justify-end">
          <button type="button" onClick={onCancel} className={btnCancel}>
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
      <div>
        <label htmlFor={`${id}-name`} className={labelClass}>
          Fabric name
        </label>
        <input
          id={`${id}-name`}
          type="text"
          required
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Harlow Velvet"
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-type`} className={labelClass}>
            Fabric type
          </label>
          <select
            id={`${id}-type`}
            value={fabricTypeId}
            onChange={(e) => setFabricTypeId(e.target.value)}
            className={inputClass}
          >
            {activeTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-width`} className={labelClass}>
            Roll width (cm)
          </label>
          <input
            id={`${id}-width`}
            type="number"
            min={1}
            step="any"
            inputMode="decimal"
            required
            value={rollWidthText}
            onChange={(e) => setRollWidthText(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      <fieldset>
        <legend className={labelClass}>Supplied by</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <input
              id={`${id}-by-customer`}
              type="radio"
              name={`${id}-supplied-by`}
              value="customer"
              checked={suppliedBy === 'customer'}
              onChange={() => setSuppliedBy('customer')}
              className="text-primary-container focus:ring-primary-container"
            />
            <label htmlFor={`${id}-by-customer`} className="text-sm text-on-surface">
              The customer
            </label>
          </div>
          <div className="flex items-center gap-2">
            <input
              id={`${id}-by-pike`}
              type="radio"
              name={`${id}-supplied-by`}
              value="pike"
              checked={suppliedBy === 'pike'}
              onChange={() => setSuppliedBy('pike')}
              className="text-primary-container focus:ring-primary-container"
            />
            <label htmlFor={`${id}-by-pike`} className="text-sm text-on-surface">
              Pike
            </label>
          </div>
        </div>
        <p className="text-xs text-on-surface-variant mt-2">
          {suppliedBy === 'pike'
            ? `Pike buys the fabric and charges per metre at the ${typeName} price in the price list.`
            : 'The customer sends the fabric to Pike, so there is no charge for it.'}
        </p>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-outline-variant/60">
        <button type="button" onClick={onCancel} className={btnCancel}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary}>
          Add fabric
        </button>
      </div>
    </form>
  );
}

function AddColourForm({
  customerId,
  fabric,
  onDone,
}: {
  customerId: string;
  fabric: CustomerFabric;
  onDone: () => void;
}) {
  const { addColour, pushToast } = usePikeStore();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [hex, setHex] = useState('#cccccc');
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const save = (another: boolean) => {
    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();
    const trimmedHex = hex.trim();
    if (!trimmedName) return setError('Enter the colour name.');
    if (!trimmedCode) return setError('Enter the colour code.');
    if (fabric.colours.some((c) => c.code.toUpperCase() === trimmedCode)) {
      return setError(`${fabric.name} already has a colour with the code ${trimmedCode}.`);
    }
    if (!HEX.test(trimmedHex)) return setError('The swatch colour must be a hex code such as #1F6F6B.');
    addColour(customerId, fabric.id, { name: trimmedName, code: trimmedCode, hex: trimmedHex.toLowerCase() });
    pushToast(`${trimmedName} ${trimmedCode} added to ${fabric.name}.`, 'success');
    if (another) {
      setName('');
      setCode('');
      setError('');
      nameRef.current?.focus();
    } else {
      onDone();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
      noValidate
      className="p-6 space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-name`} className={labelClass}>
            Colour name
          </label>
          <input
            ref={nameRef}
            id={`${id}-name`}
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Teal"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`${id}-code`} className={labelClass}>
            Colour code
          </label>
          <input
            id={`${id}-code`}
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. HV-012"
            className={`${inputClass} font-mono-code uppercase`}
          />
        </div>
      </div>
      <div className="grid grid-cols-[auto_1fr] items-end gap-4">
        <div>
          <label htmlFor={`${id}-picker`} className={labelClass}>
            Swatch colour
          </label>
          <input
            id={`${id}-picker`}
            type="color"
            value={HEX.test(hex.trim()) ? hex.trim().toLowerCase() : '#cccccc'}
            onChange={(e) => setHex(e.target.value)}
            className="w-12 h-[38px] rounded-lg border border-outline-variant cursor-pointer bg-surface-container-lowest p-1"
          />
        </div>
        <div>
          <label htmlFor={`${id}-hex`} className={labelClass}>
            Hex code
          </label>
          <input
            id={`${id}-hex`}
            type="text"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className={`${inputClass} font-mono-code`}
          />
        </div>
      </div>
      {fabric.colours.length > 0 && (
        <p className="text-xs text-on-surface-variant">
          Codes already used: <span className="font-mono-code">{fabric.colours.map((c) => c.code).join(', ')}</span>
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-outline-variant/60">
        <button type="button" onClick={onDone} className={btnCancel}>
          Close
        </button>
        <button type="button" onClick={() => save(true)} className={btnCancel}>
          Add and start another
        </button>
        <button type="submit" className={btnPrimary}>
          Add colour
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- Quotes tab

function QuotesTab({
  customer,
  quotes,
  onNewQuote,
}: {
  customer: Customer;
  quotes: Quote[];
  onNewQuote: () => void;
}) {
  const { priceOf } = usePikeStore();
  const priced = useMemo(() => quotes.map((quote) => ({ quote, price: priceOf(quote) })), [quotes, priceOf]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-on-surface-variant max-w-2xl">
          {customer.active
            ? 'Newest first. A sent quote keeps the price it was sent with.'
            : 'This customer is archived. Restore them on the Details tab to start a new quote.'}
        </p>
        <button type="button" onClick={onNewQuote} disabled={!customer.active} className={btnPrimary}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          New quote
        </button>
      </div>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <caption className="sr-only">Quotes for {customer.name}</caption>
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs font-semibold text-on-surface-variant">
                <th scope="col" className="py-3 pl-5 pr-3">
                  Quote
                </th>
                <th scope="col" className="py-3 px-3">
                  Rev
                </th>
                <th scope="col" className="py-3 px-3">
                  Status
                </th>
                <th scope="col" className="py-3 px-3">
                  Date required
                </th>
                <th scope="col" className="py-3 px-3 text-right">
                  Total (excl. VAT)
                </th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {priced.map(({ quote, price }) => {
                const badge = STATUS_BADGE[quote.status];
                const notPriced = price.lines.length === 0;
                return (
                  <tr key={quote.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3 pl-5 pr-3">
                      <Link
                        href={`/quotes/${quote.id}`}
                        className="font-mono-code font-semibold text-primary hover:underline"
                      >
                        {quote.quoteNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-3 tabular-nums">{quote.revision}</td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-lg text-xs font-medium ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">{formatDate(quote.dateRequired)}</td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {notPriced ? (
                        <>
                          <span className="text-on-surface-variant">Not priced yet</span>
                          {price.blockers[0] && (
                            <span className="block text-xs text-on-surface-variant max-w-xs ml-auto">
                              {price.blockers[0]}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="font-semibold text-on-surface">{formatMoney(price.totalExclVat)}</span>
                      )}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right">
                      <Link
                        href={`/quotes/${quote.id}`}
                        aria-label={`Open ${quote.quoteNumber} rev ${quote.revision}`}
                        className="text-xs font-semibold text-primary-container hover:text-primary"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {priced.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-on-surface-variant">
                    No quotes for {customer.name} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
