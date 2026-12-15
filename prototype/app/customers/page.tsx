'use client';

import React, { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, UserPlus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Modal } from '@/components/Modal';
import { usePikeStore } from '@/lib/pike-store';
import type { Customer, CustomerType, Quote, QuoteStatus } from '@/lib/pike-types';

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

type CustomerDraft = Omit<Customer, 'id' | 'fabrics' | 'addresses' | 'active'>;

const EMPTY_DRAFT: CustomerDraft = {
  name: '',
  type: 'furniture_maker',
  vatNumber: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  billingLine1: '',
  billingLine2: '',
  billingCity: '',
  billingPostcode: '',
  billingCountry: 'United Kingdom',
  paymentTermsDays: 30,
  notes: '',
};

const inputClass =
  'w-full px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container';
const labelClass = 'block text-xs font-medium text-on-surface-variant mb-1.5';

/** Newest first: by date created, then quote number, then revision. */
function latestQuote(quotes: Quote[]): Quote | undefined {
  return [...quotes].sort(
    (a, b) =>
      b.dateCreated.localeCompare(a.dateCreated) ||
      b.quoteNumber.localeCompare(a.quoteNumber) ||
      b.revision - a.revision,
  )[0];
}

export default function CustomersPage() {
  const router = useRouter();
  const { state, hydrated, addCustomer, pushToast } = usePikeStore();
  const [typeFilter, setTypeFilter] = useState<'all' | CustomerType>('all');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const searchId = useId();

  const activeCount = state.customers.filter((c) => c.active).length;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers
      .filter((c) => typeFilter === 'all' || c.type === typeFilter)
      .filter(
        (c) =>
          !q ||
          [c.name, c.vatNumber, c.contactName, c.contactEmail, c.billingCity, c.billingPostcode].some((v) =>
            v.toLowerCase().includes(q),
          ),
      )
      .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name))
      .map((customer) => {
        const quotes = state.quotes.filter((qt) => qt.customerId === customer.id);
        return { customer, quoteCount: quotes.length, latest: latestQuote(quotes) };
      });
  }, [state.customers, state.quotes, typeFilter, search]);

  const handleCreate = (draft: CustomerDraft) => {
    const created = addCustomer({ ...draft, active: true });
    setAddOpen(false);
    pushToast(`${created.name} added. Add their delivery addresses and fabrics next.`, 'success');
    router.push(`/customers/${created.id}`);
  };

  return (
    <AppShell
      headerLeft={
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold font-headline text-primary tracking-tight">Customers</h1>
          {hydrated && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-surface-container-high text-on-surface-variant border border-outline-variant/50 tabular-nums">
              {activeCount} active
            </span>
          )}
        </div>
      }
      headerRight={
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          disabled={!hydrated}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-on-primary bg-primary-container hover:bg-primary transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add customer</span>
        </button>
      }
      footerText="Each customer has their own fabrics, colours and delivery addresses. Prices come from the price list, not the customer."
    >
      {!hydrated ? (
        <p className="text-sm text-on-surface-variant">Loading…</p>
      ) : (
        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
          <div className="p-4 border-b border-outline-variant/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by customer type">
              {(
                [
                  { key: 'all', label: 'All types' },
                  { key: 'furniture_maker', label: TYPE_LABELS.furniture_maker },
                  { key: 'fabric_brand', label: TYPE_LABELS.fabric_brand },
                  { key: 'retailer', label: TYPE_LABELS.retailer },
                ] as const
              ).map((btn) => {
                const active = typeFilter === btn.key;
                return (
                  <button
                    key={btn.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTypeFilter(btn.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                      active
                        ? 'font-semibold bg-primary-container text-on-primary'
                        : 'font-medium text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
            <div className="relative w-full sm:w-72">
              <label htmlFor={searchId} className="sr-only">
                Search customers
              </label>
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id={searchId}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, contact, city or postcode"
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs font-semibold text-on-surface-variant">
                  <th scope="col" className="py-3 pl-5 pr-3">
                    Customer
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Type
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Contact
                  </th>
                  <th scope="col" className="py-3 px-3 text-right">
                    Addresses
                  </th>
                  <th scope="col" className="py-3 px-3 text-right">
                    Fabrics
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Quotes
                  </th>
                  <th scope="col" className="py-3 pl-3 pr-5 text-right">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50 text-sm">
                {rows.map(({ customer: c, quoteCount, latest }) => {
                  const activeAddresses = c.addresses.filter((a) => a.active).length;
                  const archivedAddresses = c.addresses.length - activeAddresses;
                  const activeFabrics = c.fabrics.filter((f) => f.active).length;
                  const archivedFabrics = c.fabrics.length - activeFabrics;
                  return (
                    <tr
                      key={c.id}
                      className={`hover:bg-surface-container-low/50 transition-colors ${c.active ? '' : 'opacity-70'}`}
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/customers/${c.id}`}
                            className="font-semibold text-on-surface hover:text-primary transition-colors"
                          >
                            {c.name}
                          </Link>
                          {!c.active && (
                            <span className="px-2 py-0.5 rounded-lg text-xs font-medium bg-surface-container-high text-on-surface-variant">
                              Archived
                            </span>
                          )}
                        </div>
                        {c.vatNumber && (
                          <div className="text-xs font-mono-code text-on-surface-variant">{c.vatNumber}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-secondary-container text-primary whitespace-nowrap">
                          {TYPE_LABELS[c.type]}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="text-on-surface">{c.contactName || '—'}</div>
                        {c.contactEmail && <div className="text-xs text-on-surface-variant">{c.contactEmail}</div>}
                        {c.contactPhone && (
                          <div className="text-xs text-on-surface-variant tabular-nums">{c.contactPhone}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums">
                        <div className="font-medium text-on-surface">{activeAddresses}</div>
                        {archivedAddresses > 0 && (
                          <div className="text-xs text-on-surface-variant">+{archivedAddresses} archived</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums">
                        <div className="font-medium text-on-surface">{activeFabrics}</div>
                        {archivedFabrics > 0 && (
                          <div className="text-xs text-on-surface-variant">+{archivedFabrics} archived</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        {quoteCount === 0 ? (
                          <span className="text-on-surface-variant">None yet</span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="tabular-nums font-medium text-on-surface">{quoteCount}</span>
                            {latest && (
                              <span className="text-xs text-on-surface-variant">
                                latest{' '}
                                <span
                                  className={`ml-0.5 px-2 py-0.5 rounded-lg text-xs font-medium ${STATUS_BADGE[latest.status].className}`}
                                >
                                  {STATUS_BADGE[latest.status].label}
                                </span>
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <Link
                          href={`/customers/${c.id}`}
                          aria-label={`Open ${c.name}`}
                          className="text-xs font-semibold text-primary-container hover:text-primary"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-on-surface-variant">
                      {state.customers.length === 0
                        ? 'No customers yet. Use "Add customer" to add the first one.'
                        : 'No customers match your search.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add customer"
        subtitle="Contact and billing details. Add delivery addresses and fabrics on the customer's page."
        maxWidthClass="max-w-2xl"
      >
        {addOpen && <AddCustomerForm onCancel={() => setAddOpen(false)} onSave={handleCreate} />}
      </Modal>
    </AppShell>
  );
}

function AddCustomerForm({ onCancel, onSave }: { onCancel: () => void; onSave: (draft: CustomerDraft) => void }) {
  const [draft, setDraft] = useState<CustomerDraft>(EMPTY_DRAFT);
  const [termsText, setTermsText] = useState(String(EMPTY_DRAFT.paymentTermsDays));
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
    onSave({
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
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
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
            placeholder="e.g. Pennine Upholstery Ltd"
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
            placeholder="GB123456789"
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
          placeholder="e.g. Deliveries before 10am only."
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-outline-variant/60">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm font-medium text-on-surface hover:bg-surface-container transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors shadow-sm"
        >
          Add customer
        </button>
      </div>
    </form>
  );
}
