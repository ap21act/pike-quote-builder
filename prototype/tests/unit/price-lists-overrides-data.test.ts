import { describe, expect, it } from 'vitest';
import {
  applyOverride,
  clearOverrides,
  missingCosts,
  priceListDisplayStatus,
  priceListForDate,
  priceListValidTo,
  priceQuote,
} from '@/lib/engine';
import { liveList, price, seed, workedExample } from './helpers';

describe('which price list a quote uses', () => {
  const state = seed();

  it('uses the approved list valid on the pricing date, never a draft', () => {
    expect(priceListForDate(state.priceLists, '2026-12-14')?.name).toBe('2027 prices');
    expect(priceListForDate(state.priceLists, '2026-11-30')?.name).toBe('2026 prices');
    // Spring 2027 is still a draft, so 2027 prices carries on after 1 Mar 2027.
    expect(priceListForDate(state.priceLists, '2027-03-05')?.name).toBe('2027 prices');
    expect(priceListForDate(state.priceLists, '2025-06-01')).toBeNull();
  });

  it('uses the next list from its first day once it is approved', () => {
    const approved = seed();
    approved.priceLists.find((l) => l.id === 'pl-2027-spring')!.status = 'live';
    expect(priceListForDate(approved.priceLists, '2027-02-28')?.name).toBe('2027 prices');
    expect(priceListForDate(approved.priceLists, '2027-03-01')?.name).toBe('Spring 2027 prices');
    const spring = approved.priceLists.find((l) => l.id === 'pl-2027-spring')!;
    expect(priceListDisplayStatus(spring, approved.priceLists, '2026-12-14')).toBe('Scheduled');
    expect(priceListValidTo(liveList(approved), approved.priceLists)).toBe('2027-02-28');
  });

  it('shows each list as Draft, Live or Retired', () => {
    expect(state.priceLists.map((l) => [l.name, priceListDisplayStatus(l, state.priceLists, '2026-12-14')])).toEqual([
      ['Spring 2027 prices', 'Draft'],
      ['2027 prices', 'Live'],
      ['2026 prices', 'Retired'],
    ]);
    expect(priceListValidTo(state.priceLists[2], state.priceLists)).toBe('2026-11-30');
  });

  it('a draft priced on a later day picks up a newly approved list', () => {
    const later = seed();
    later.priceLists.find((l) => l.id === 'pl-2027-spring')!.status = 'live';
    const quote = { ...workedExample(later), dateRequired: '2027-04-30', deliveries: workedExample(later).deliveries };
    const result = price(later, quote, '2027-03-02');
    expect(result.priceListName).toBe('Spring 2027 prices');
    expect(result.setup).toBe(54.25); // 14 × 15 ÷ 60 × £15.50
  });

  it('every approved list is complete, and a gap is reported', () => {
    for (const list of state.priceLists) expect(missingCosts(list, state.catalogue)).toEqual([]);
    const gap = structuredClone(liveList(state));
    gap.rates.labourPerHour = undefined as unknown as number;
    gap.shapeCosts = gap.shapeCosts.filter((c) => c.shapeId !== 'oval');
    gap.rules[0].limitMeasure = null;
    expect(missingCosts(gap, state.catalogue)).toEqual([
      'Rates: labour rate',
      'Swatch shapes: Oval',
      'Rules: MAX_SWATCHES (no limit)',
    ]);
  });
});

describe('prices changed by hand', () => {
  it('uses the typed value, marks the line and logs who changed what', () => {
    const state = seed();
    let quote = workedExample(state);
    const before = price(state, quote);
    quote = applyOverride(quote, before, 'setup', 60, 'Jane Smith', '2026-12-14T10:30:00');
    const after = price(state, quote);

    expect(after.setup).toBe(60);
    expect(after.productionCost).toBe(6998.89);
    expect(after.lines.find((l) => l.key === 'setup')).toEqual(
      expect.objectContaining({ computed: 52.5, value: 60, overridden: true }),
    );
    expect(after.overriddenKeys).toEqual(['setup']);
    expect(after.warnings).toEqual(['Changed by hand: 1. Setup £52.50 → £60.00.']);
    expect(quote.overrideLog).toEqual([
      { key: 'setup', label: '1. Setup', from: 52.5, to: 60, by: 'Jane Smith', at: '2026-12-14T10:30:00' },
    ]);
  });

  it('a markup override changes the markup only', () => {
    const state = seed();
    const quote = workedExample(state);
    const result = price(state, applyOverride(quote, price(state, quote), 'markupPct', 25, 'Jane Smith', 't'));
    expect(result.markupPct).toBe(25);
    expect(result.markupAmount).toBe(1922.63); // 25% of 7,690.53
    expect(result.totalExclVat).toBe(10328.16);
  });

  it('removing an override goes back to the engine figure and is logged', () => {
    const state = seed();
    let quote = workedExample(state);
    quote = applyOverride(quote, price(state, quote), 'shipping', 650, 'Jane Smith', 't1');
    expect(price(state, quote).totalExclVat).toBe(10647.69);
    quote = clearOverrides(quote, price(state, quote), 'Sam Patel', 't2');
    expect(quote.priceOverrides).toEqual({});
    expect(price(state, quote).totalExclVat).toBe(10712.69);
    expect(quote.overrideLog.map((e) => [e.key, e.from, e.to, e.by])).toEqual([
      ['shipping', 715, 650, 'Jane Smith'],
      ['shipping', 650, null, 'Sam Patel'],
    ]);
  });

  it('a sent quote cannot be changed', () => {
    const state = seed();
    const sent = state.quotes.find((q) => q.status === 'sent')!;
    expect(applyOverride(sent, sent.lockedSnapshot!, 'setup', 1, 'Jane Smith', 't')).toBe(sent);
  });
});

describe('seed data in data/', () => {
  const state = seed();

  it('every sent quote keeps the breakdown the engine gave on its send date', () => {
    for (const quote of state.quotes.filter((q) => q.status !== 'draft')) {
      const again = priceQuote({
        quote,
        customer: state.customers.find((c) => c.id === quote.customerId),
        catalogue: state.catalogue,
        priceLists: state.priceLists,
        pricingDate: quote.sentAt!,
      });
      expect(quote.lockedSnapshot, `${quote.quoteNumber} rev ${quote.revision}`).toEqual(again);
    }
  });

  it('every quote uses its own customer’s colours and addresses', () => {
    for (const quote of state.quotes) {
      const customer = state.customers.find((c) => c.id === quote.customerId)!;
      const colourIds = new Set(customer.fabrics.flatMap((f) => f.colours.map((c) => c.id)));
      const addressIds = new Set(customer.addresses.map((a) => a.id));
      expect(quote.selectedColourIds.every((id) => colourIds.has(id))).toBe(true);
      expect(quote.deliveries.every((d) => addressIds.has(d.addressId))).toBe(true);
    }
  });

  it('ids are unique', () => {
    const ids = [
      ...state.quotes.map((q) => q.id),
      ...state.customers.flatMap((c) => [c.id, ...c.addresses.map((a) => a.id), ...c.fabrics.flatMap((f) => [f.id, ...f.colours.map((x) => x.id)])]),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });
});
