// docs/pricing-model.md, section 3: PQ-2027-0001 rev 1 for Acme Sofas Ltd must come to £10,712.69.
import { describe, expect, it } from 'vitest';
import { price, seed, workedExample } from './helpers';

describe('worked example PQ-2027-0001', () => {
  const state = seed();
  const result = price(state, workedExample(state));

  it('is priced with the 2027 list on 14 Dec 2026', () => {
    expect(result.priceListName).toBe('2027 prices');
    expect(result.pricedOn).toBe('2026-12-14');
  });

  it('matches every production cost line', () => {
    expect(result.setup).toBe(52.5);
    expect(result.labour).toBe(2050);
    expect(result.machine).toBe(388.89);
    expect(result.materials).toBe(3500);
    expect(result.assembly).toBe(1000);
    expect(result.formatCharge).toBe(0);
    expect(result.tooling).toBe(0);
    expect(result.fabricCost).toBe(0);
    expect(result.productionCost).toBe(6991.39);
  });

  it('counts 12 working days to 4 Jan 2027 and applies Priority +10%', () => {
    expect(result.workingDaysCount).toBe(12);
    expect(result.leadTimeBand).toBe('Priority');
    expect(result.leadTimeSurchargePct).toBe(10);
    expect(result.leadTimeCost).toBe(699.14);
    expect(result.leadTimeExplanation).toBe(
      '12 working days from 14 Dec 2026, skipping weekends and the non-working days on 25 Dec, 28 Dec and 1 Jan → Priority band, +10%',
    );
  });

  it('adds no rule adjustment and a 30% markup', () => {
    expect(result.ruleAdjustments).toBe(0);
    expect(result.markupPct).toBe(30);
    expect(result.markupAmount).toBe(2307.16);
    expect(result.priceBeforeShipping).toBe(9997.69);
  });

  it('charges shipping and handling per address', () => {
    expect(result.deliveries.map((d) => [d.label, d.zoneName, d.books, d.shipping, d.handling, d.total])).toEqual([
      ['Leeds showroom', 'UK mainland', 300, 145, 38, 183],
      ['Glasgow showroom', 'UK mainland', 250, 125, 33, 158],
      ['Manchester showroom', 'UK mainland', 200, 105, 28, 133],
      ['Bristol showroom', 'UK mainland', 150, 85, 23, 108],
      ['Inverness showroom', 'UK remote', 100, 115, 18, 133],
    ]);
    expect(result.shippingCost).toBe(715);
  });

  it('totals £10,712.69 excluding VAT, £10.71 a book', () => {
    expect(result.totalExclVat).toBe(10712.69);
    expect(result.perBook).toBe(10.71);
  });

  it('works out the fabric to send: 18.5 m for each colour', () => {
    expect(result.fabricToSend).toEqual([
      expect.objectContaining({ fabricName: 'Harlow Velvet', colours: 8, metresPerColour: 18.5, totalMetres: 148, charge: 0 }),
      expect.objectContaining({ fabricName: 'Brook Chenille', colours: 6, metresPerColour: 18.5, totalMetres: 111, charge: 0 }),
    ]);
  });

  it('passes every rule and can be sent', () => {
    expect(result.selectedSwatchCount).toBe(14);
    expect(result.bookCapacity).toBe(24);
    expect(result.ruleResults.filter((r) => r.applies)).toEqual([]);
    expect(result.blockers).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.canSend).toBe(true);
  });

  it('breakdown adds up exactly', () => {
    const sum = (ns: number[]) => Math.round(ns.reduce((a, b) => a + b, 0) * 100) / 100;
    expect(sum([result.setup, result.labour, result.machine, result.materials, result.assembly, result.formatCharge, result.tooling, result.fabricCost])).toBe(result.productionCost);
    expect(sum([result.productionCost, result.leadTimeCost, result.ruleAdjustments, result.markupAmount])).toBe(result.priceBeforeShipping);
    expect(sum([result.priceBeforeShipping, result.shippingCost])).toBe(result.totalExclVat);
  });
});
