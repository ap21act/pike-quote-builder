// Rules come from the price list's data; the edge cases are docs/pricing-model.md, section 4.
import { describe, expect, it } from 'vitest';
import type { QuoteRule } from '@/lib/pike-types';
import { liveList, price, seed, workedExample } from './helpers';

function applied(result: ReturnType<typeof price>) {
  return result.ruleResults.filter((r) => r.applies).map((r) => r.code);
}

describe('rules from the price list', () => {
  it('SMALL_ORDER adds 10% to the cost after the lead-time surcharge, under 50 books', () => {
    const state = seed();
    const quote = { ...workedExample(state), quantity: 40, deliveries: [{ addressId: 'c-acme-addr-leeds', books: 40 }] };
    const result = price(state, quote);
    expect(applied(result)).toEqual(['SMALL_ORDER']);
    expect(result.ruleAdjustmentPcts).toEqual([10]);
    const expected = Math.round((result.productionCost + result.leadTimeCost) * 0.1 * 100) / 100;
    expect(result.ruleAdjustments).toBe(expected);
    expect(result.warnings).toContain('Fewer than 50 books: 10% small-order charge added.');
    expect(result.canSend).toBe(true);
  });

  it('MIN_QUANTITY blocks fewer than 10 books', () => {
    const state = seed();
    const quote = { ...workedExample(state), quantity: 5, deliveries: [{ addressId: 'c-acme-addr-leeds', books: 5 }] };
    const result = price(state, quote);
    expect(applied(result)).toEqual(['MIN_QUANTITY', 'SMALL_ORDER']);
    expect(result.blockers).toContain('The minimum order is 10 books.');
    expect(result.canSend).toBe(false);
  });

  it('DELIVERY_SPLIT blocks when deliveries do not add up to the books', () => {
    const state = seed();
    const quote = workedExample(state);
    quote.deliveries[0].books = 299;
    const result = price(state, quote);
    expect(result.deliveredBooks).toBe(999);
    expect(applied(result)).toEqual(['DELIVERY_SPLIT']);
    expect(result.canSend).toBe(false);
  });

  it('MAX_SWATCHES blocks more colours than fit; SWATCH_TOO_BIG blocks a swatch bigger than the page', () => {
    const state = seed();
    const tooMany = { ...workedExample(state), swatchWidthMm: 200, swatchHeightMm: 200 };
    expect(applied(price(state, tooMany))).toEqual(['MAX_SWATCHES', 'SWATCH_TOO_BIG']);

    const fits = { ...workedExample(state), swatchWidthMm: 80, swatchHeightMm: 80 };
    expect(price(state, fits).bookCapacity).toBe(144);
    expect(applied(price(state, fits))).toEqual([]);
  });

  it('CUSTOM_SIZE_REQUIRED blocks a custom book with no page size, and the format charge applies', () => {
    const state = seed();
    const noSize = { ...workedExample(state), bookFormatId: 'custom' };
    expect(applied(price(state, noSize))).toContain('CUSTOM_SIZE_REQUIRED');

    const sized = { ...noSize, customPageWidthMm: 250, customPageHeightMm: 320, swatchWidthMm: 100, swatchHeightMm: 100 };
    const result = price(state, sized);
    expect(applied(result)).toEqual([]);
    expect(result.formatCharge).toBe(150);
    expect(result.materials).toBe(4500);
  });

  it('NO_SWATCHES blocks a quote with no colours', () => {
    const state = seed();
    const result = price(state, { ...workedExample(state), selectedColourIds: [] });
    expect(applied(result)).toEqual(['NO_SWATCHES']);
  });

  it('a rule changed in the data changes the price, with no code change', () => {
    const state = seed();
    const smallOrder = liveList(state).rules.find((r) => r.code === 'SMALL_ORDER')!;
    smallOrder.limit = 2000;
    smallOrder.adjustmentPct = 5;
    const result = price(state, workedExample(state));
    expect(applied(result)).toEqual(['SMALL_ORDER']);
    expect(result.ruleAdjustments).toBe(384.53); // 5% of 6,991.39 + 699.14
  });

  it('a new rule added as data is checked, e.g. a warning when Pike supplies fabric', () => {
    const state = seed();
    const rule: QuoteRule = {
      id: 'test-pike-fabric',
      code: 'PIKE_FABRIC',
      label: 'Fabric Pike supplies',
      measure: 'pike_supplied_colours',
      operator: 'gt',
      limit: 0,
      limitMeasure: null,
      action: 'warn',
      adjustmentPct: null,
      message: 'Pike supplies some fabric: check stock before sending.',
      active: true,
    };
    liveList(state).rules.push(rule);
    const quote = workedExample(state);
    expect(price(state, quote).warnings).toEqual([]);
    quote.selectedColourIds.push('c-acme-ml-ml-01');
    const result = price(state, quote);
    expect(result.warnings).toContain(rule.message);
    expect(result.canSend).toBe(true);
  });

  it('two price adjustments multiply', () => {
    const state = seed();
    liveList(state).rules.push({
      ...liveList(state).rules.find((r) => r.code === 'SMALL_ORDER')!,
      id: 'test-second',
      code: 'TEST_SECOND',
      limit: 5000,
      adjustmentPct: 20,
    });
    const quote = { ...workedExample(state), quantity: 40, deliveries: [{ addressId: 'c-acme-addr-leeds', books: 40 }] };
    const result = price(state, quote);
    const base = result.productionCost + result.leadTimeCost;
    expect(result.ruleAdjustments).toBe(Math.round(base * (1.1 * 1.2 - 1) * 100) / 100);
  });

  it('an inactive rule is not checked', () => {
    const state = seed();
    liveList(state).rules.find((r) => r.code === 'MIN_QUANTITY')!.active = false;
    const quote = { ...workedExample(state), quantity: 5, deliveries: [{ addressId: 'c-acme-addr-leeds', books: 5 }] };
    expect(applied(price(state, quote))).toEqual(['SMALL_ORDER']);
  });
});

describe('edge cases', () => {
  it('blocks a date required under 3 working days away, or in the past', () => {
    const state = seed();
    const soon = price(state, { ...workedExample(state), dateRequired: '2026-12-16' });
    expect(soon.workingDaysCount).toBe(2);
    expect(soon.leadTimeBand).toBeNull();
    expect(soon.canSend).toBe(false);
    expect(soon.blockers[0]).toMatch(/only 2 working days away/);

    const past = price(state, { ...workedExample(state), dateRequired: '2026-12-01' });
    expect(past.workingDaysCount).toBe(0);
    expect(past.canSend).toBe(false);
  });

  it('charges Pike-supplied fabric per metre at the fabric type price (line 8)', () => {
    const state = seed();
    const quote = workedExample(state);
    quote.selectedColourIds.push('c-acme-ml-ml-01', 'c-acme-ml-ml-02', 'c-acme-ml-ml-03', 'c-acme-ml-ml-04');
    const result = price(state, quote);
    const linen = result.fabricToSend.find((f) => f.fabricName === 'Marlow Linen')!;
    // 150 cm roll, 150 mm swatches: 10 across, 100 rows, 15 m + 12% waste = 16.8 m a colour.
    expect(linen).toEqual(expect.objectContaining({ suppliedBy: 'pike', colours: 4, metresPerColour: 16.8, totalMetres: 67.2 }));
    expect(result.fabricCost).toBe(806.4); // 67.2 m × £12.00
    expect(result.pikeSwatchCount).toBe(4);
    expect(result.selectedSwatchCount).toBe(18);
  });

  it('stops with a clear message when Pike supplies a fabric type with no price per metre', () => {
    const state = seed();
    liveList(state).fabricTypeCosts.find((c) => c.fabricTypeId === 'linen')!.pricePerMetre = null;
    const quote = workedExample(state);
    quote.selectedColourIds.push('c-acme-ml-ml-01');
    const result = price(state, quote);
    expect(result.canSend).toBe(false);
    expect(result.blockers).toEqual(['Marlow Linen is supplied by Pike, but 2027 prices has no price per metre for linen.']);
    expect(result.totalExclVat).toBe(0);
  });

  it('stops with a clear message when a cost is missing from the price list', () => {
    const state = seed();
    const list = liveList(state);
    list.formatCosts = list.formatCosts.filter((c) => c.formatId !== 'a4');
    expect(price(state, workedExample(state)).blockers).toEqual(['2027 prices has no costs for the A4 fabric book.']);

    const state2 = seed();
    liveList(state2).shippingRates = liveList(state2).shippingRates.filter((r) => r.zoneId !== 'uk-remote');
    expect(price(state2, workedExample(state2)).blockers).toEqual([
      "2027 prices has no shipping rate for Inverness showroom's zone (UK remote).",
    ]);
  });

  it("refuses another customer's colour or address, even if the screen was bypassed", () => {
    const state = seed();
    const colour = workedExample(state);
    colour.selectedColourIds.push('c-oak-hv-ohv-1'); // Oakline's Harlow Velvet, not Acme's
    expect(price(state, colour).blockers).toContain("A chosen colour is not one of Acme Sofas Ltd's fabrics. Remove it and choose again.");

    const address = workedExample(state);
    address.deliveries[0].addressId = 'c-oakline-addr-hq';
    expect(price(state, address).blockers).toContain("A delivery address is not one of Acme Sofas Ltd's addresses. Remove it and choose again.");
  });

  it('charges two allocations to the same address as one delivery', () => {
    const state = seed();
    const quote = workedExample(state);
    quote.deliveries = [
      { addressId: 'c-acme-addr-leeds', books: 600 },
      { addressId: 'c-acme-addr-leeds', books: 400 },
    ];
    const result = price(state, quote);
    expect(result.deliveries).toHaveLength(1);
    expect(result.deliveries[0].total).toBe(25 + 400 + 8 + 100);
  });

  it('a circle costs more labour and machine time, and its tooling', () => {
    const state = seed();
    const result = price(state, { ...workedExample(state), swatchShapeId: 'circle', swatchWidthMm: 100, swatchHeightMm: 100 });
    expect(result.labour).toBe(2665); // 2,050 × 1.30
    expect(result.machine).toBe(505.56); // 388.89 unrounded × 1.30
    expect(result.tooling).toBe(80);
  });
});
