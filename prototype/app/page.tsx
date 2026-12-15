'use client';

// Quotes list (UI sketch screen 1). Every total comes from the engine, or from the breakdown
// saved when the quote was sent.

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ImportExportGroup } from '@/components/ImportExportGroup';
import { LeadTimeChip, STATUS_LABELS, StatusChip } from '@/components/quote/chips';
import { exportAsExcel, exportAsJson } from '@/lib/excel-json';
import { formatDate, formatMoney, formatNumber, priceListForDate } from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';
import type { QuoteStatus } from '@/lib/pike-types';

const FILTERS: Array<'all' | QuoteStatus> = ['all', 'draft', 'sent', 'accepted', 'declined', 'expired', 'superseded'];

export default function QuotesPage() {
  const router = useRouter();
  const { state, hydrated, priceOf, createQuote, pushToast } = usePikeStore();
  const [filter, setFilter] = useState<'all' | QuoteStatus>('all');
  const [search, setSearch] = useState('');

  const today = state.settings.todayIso;
  const liveList = priceListForDate(state.priceLists, today);

  const rows = useMemo(
    () =>
      state.quotes
        .map((quote) => {
          const customer = state.customers.find((c) => c.id === quote.customerId);
          const replacement = state.quotes.find((q) => q.replacesQuoteId === quote.id);
          return {
            quote,
            customerName: quote.lockedCustomerName ?? customer?.name ?? 'Unknown customer',
            price: priceOf(quote),
            replacedBy: replacement?.revision,
          };
        })
        .sort((a, b) =>
          a.quote.quoteNumber === b.quote.quoteNumber
            ? b.quote.revision - a.quote.revision
            : b.quote.quoteNumber.localeCompare(a.quote.quoteNumber),
        ),
    [state.quotes, state.customers, priceOf],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const r of rows) c[r.quote.status] = (c[r.quote.status] ?? 0) + 1;
    return c;
  }, [rows]);

  const visible = rows.filter(({ quote, customerName }) => {
    if (filter !== 'all' && quote.status !== filter) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      quote.quoteNumber.toLowerCase().includes(q) ||
      customerName.toLowerCase().includes(q) ||
      quote.customerReference.toLowerCase().includes(q)
    );
  });

  const handleNewQuote = () => {
    const created = createQuote();
    pushToast(`Created draft ${created.quoteNumber}.`, 'success');
    router.push(`/quotes/${created.id}`);
  };

  const exportRows = () =>
    rows.map(({ quote, customerName, price }) => ({
      Quote: quote.quoteNumber,
      Rev: quote.revision,
      Customer: customerName,
      Books: quote.quantity,
      DateRequired: quote.dateRequired,
      LeadTime: price.leadTimeBand ?? '',
      TotalExclVatGBP: price.totalExclVat,
      Status: STATUS_LABELS[quote.status],
      ValidUntil: quote.validUntil,
      PriceList: price.priceListName,
    }));

  return (
    <AppShell
      headerLeft={<h1 className="text-xl font-bold font-headline text-primary tracking-tight">Quotes</h1>}
      headerRight={
        <>
          <ImportExportGroup
            onExportExcel={() => exportAsExcel('pike-quotes', [{ name: 'quotes', rows: exportRows() }])}
            onExportJson={() => exportAsJson('pike-quotes', state.quotes)}
          />
          <button
            type="button"
            onClick={handleNewQuote}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-on-primary bg-primary-container hover:bg-primary transition-colors duration-150 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New quote
          </button>
        </>
      }
      footerText="Sent quotes are locked. A change creates a new revision and the old one becomes Superseded."
    >
      <p className="text-sm text-on-surface-variant -mt-2">
        Prices:{' '}
        {liveList ? (
          <>
            <Link href="/admin/price-lists" className="font-semibold text-primary hover:underline">
              {liveList.name}
            </Link>{' '}
            (live since {formatDate(liveList.validFrom)})
          </>
        ) : (
          'no live price list'
        )}
      </p>

      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
        <div className="p-4 border-b border-outline-variant/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
            {FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                  filter === key
                    ? 'font-semibold bg-primary-container text-on-primary'
                    : 'font-medium text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {key === 'all' ? 'All' : STATUS_LABELS[key]} {counts[key] ?? 0}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
            <label htmlFor="quote-search" className="sr-only">
              Search quotes
            </label>
            <input
              id="quote-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quotes"
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant text-sm focus:outline-none focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/60 text-xs font-semibold text-on-surface-variant">
                <th className="py-3 pl-5 pr-3">Quote</th>
                <th className="py-3 px-3">Rev</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3 text-right">Books</th>
                <th className="py-3 px-3">Date required</th>
                <th className="py-3 px-3">Lead time</th>
                <th className="py-3 px-3 text-right">Total (excl. VAT)</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5">Valid until</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {!hydrated ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-on-surface-variant">
                    Loading…
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-on-surface-variant">
                    No quotes match. Clear the search or choose another filter.
                  </td>
                </tr>
              ) : (
                visible.map(({ quote, customerName, price, replacedBy }) => {
                  const muted = quote.status === 'superseded';
                  return (
                    <tr key={quote.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 font-mono-code whitespace-nowrap">
                        <Link
                          href={`/quotes/${quote.id}`}
                          className={`hover:underline ${muted ? 'text-on-surface-variant' : 'font-semibold text-primary'}`}
                        >
                          {quote.quoteNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-3 tabular-nums">{quote.revision}</td>
                      <td className={`py-3.5 px-3 ${muted ? 'text-on-surface-variant' : 'font-medium'}`}>{customerName}</td>
                      <td className="py-3.5 px-3 text-right tabular-nums">{formatNumber(quote.quantity)}</td>
                      <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">{formatDate(quote.dateRequired)}</td>
                      <td className="py-3.5 px-3">
                        <LeadTimeChip band={price.leadTimeBand} pct={price.leadTimeSurchargePct} />
                      </td>
                      <td className={`py-3.5 px-3 text-right tabular-nums ${muted ? 'text-on-surface-variant' : 'font-semibold'}`}>
                        {price.canSend || quote.status !== 'draft' ? formatMoney(price.totalExclVat) : '—'}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusChip status={quote.status}>
                          {quote.status === 'superseded' && replacedBy
                            ? `Superseded (replaced by rev ${replacedBy})`
                            : undefined}
                        </StatusChip>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 whitespace-nowrap tabular-nums">
                        {quote.status === 'sent' ? formatDate(quote.validUntil) : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
