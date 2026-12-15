// The pieces of docs/pricing-model.md on their own: fit, fabric metres, working days, bands.
import { describe, expect, it } from 'vitest';
import { countWorkingDays, fabricMetresPerColour, leadTimeBandFor, pageFit, roundPenny } from '@/lib/engine';
import { liveList, seed } from './helpers';

const state = seed();
const a4 = state.catalogue.bookFormats.find((f) => f.id === 'a4')!;
const custom = state.catalogue.bookFormats.find((f) => f.id === 'custom')!;

describe('page fit (section 1 table)', () => {
  it.each([
    [150, 150, 1, 1, 24],
    [80, 80, 2, 3, 144],
    [100, 100, 1, 2, 48], // a 100 mm circle is fitted by its 100 × 100 bounding box
    [300, 300, 0, 0, 0],
  ])('%i × %i mm swatch on A4: %i × %i per page, %i in the book', (w, h, cols, rows, capacity) => {
    const fit = pageFit(a4, w, h);
    expect([fit.cols, fit.rows, fit.capacity]).toEqual([cols, rows, capacity]);
    expect(fit.fitsOnPage).toBe(capacity > 0);
  });

  it('uses the page size entered for a custom book, and flags it when missing', () => {
    expect(pageFit(custom, 100, 100).sizeMissing).toBe(true);
    const fit = pageFit(custom, 100, 100, 250, 320);
    expect(fit.sizeMissing).toBe(false);
    expect([fit.cols, fit.rows]).toEqual([2, 2]);
  });
});

describe('fabric needed per colour', () => {
  it('Harlow Velvet: 9 across a 140 cm roll, 112 rows, 18.5 m with 10% waste', () => {
    expect(
      fabricMetresPerColour({ rollWidthCm: 140, swatchWidthMm: 150, swatchHeightMm: 150, books: 1000, wastePct: 10, extraWastePct: 0 }),
    ).toEqual({ across: 9, rows: 112, metres: 18.5 });
  });

  it('rounds up to the next 0.1 m but leaves an exact tenth alone', () => {
    expect(fabricMetresPerColour({ rollWidthCm: 100, swatchWidthMm: 100, swatchHeightMm: 100, books: 100, wastePct: 0, extraWastePct: 0 }).metres).toBe(1);
    expect(fabricMetresPerColour({ rollWidthCm: 100, swatchWidthMm: 100, swatchHeightMm: 101, books: 100, wastePct: 0, extraWastePct: 0 }).metres).toBe(1.1);
  });

  it('adds the shape extra waste on top of the fabric waste', () => {
    expect(fabricMetresPerColour({ rollWidthCm: 140, swatchWidthMm: 150, swatchHeightMm: 150, books: 1000, wastePct: 10, extraWastePct: 5 }).metres).toBe(19.5);
  });

  it('has no answer when the swatch is wider than the roll', () => {
    expect(fabricMetresPerColour({ rollWidthCm: 10, swatchWidthMm: 150, swatchHeightMm: 150, books: 10, wastePct: 10, extraWastePct: 0 }).metres).toBeNull();
  });
});

describe('working days and lead-time bands', () => {
  const days = state.catalogue.nonWorkingDays;

  it('14 Dec 2026 to 4 Jan 2027 is 12 working days, skipping 3 bank holidays', () => {
    const count = countWorkingDays('2026-12-14', '2027-01-04', days);
    expect(count.days).toBe(12);
    expect(count.skipped.map((d) => d.day)).toEqual(['2026-12-25', '2026-12-28', '2027-01-01']);
  });

  it('gives 0 for today or a past date', () => {
    expect(countWorkingDays('2026-12-14', '2026-12-14', days).days).toBe(0);
    expect(countWorkingDays('2026-12-14', '2026-12-01', days).days).toBe(0);
  });

  it('a shutdown day added as data is skipped too', () => {
    const withShutdown = [...days, { id: 'x', day: '2026-12-29', reason: 'shutdown' as const, description: 'Christmas shutdown' }];
    expect(countWorkingDays('2026-12-14', '2027-01-04', withShutdown).days).toBe(11);
  });

  it.each([
    [30, 'Standard'],
    [15, 'Standard'],
    [14, 'Priority'],
    [10, 'Priority'],
    [9, 'Rush'],
    [5, 'Rush'],
    [4, 'Express'],
    [3, 'Express'],
    [2, null],
    [0, null],
  ])('%i working days → %s', (n, band) => {
    expect(leadTimeBandFor(n, liveList(state).leadTimeBands)?.band ?? null).toBe(band);
  });
});

describe('rounding', () => {
  it('rounds half a penny up, without float noise', () => {
    expect(roundPenny(388.8888)).toBe(388.89);
    expect(roundPenny(699.139)).toBe(699.14);
    expect(roundPenny(1.005)).toBe(1.01);
    expect(roundPenny(2307.159)).toBe(2307.16);
  });
});
