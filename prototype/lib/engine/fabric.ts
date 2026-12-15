// Fabric needed per colour (docs/pricing-model.md, "Fabric needed, per colour").

export interface FabricMetres {
  /** Swatches across the roll = ⌊roll width ÷ swatch width⌋ */
  across: number;
  /** Rows = ⌈books ÷ swatches across⌉ */
  rows: number;
  /** Metres for one colour, rounded up to 0.1 m. Null when the swatch is wider than the roll. */
  metres: number | null;
}

export function fabricMetresPerColour(opts: {
  rollWidthCm: number;
  swatchWidthMm: number;
  swatchHeightMm: number;
  books: number;
  wastePct: number;
  extraWastePct: number;
}): FabricMetres {
  const across = opts.swatchWidthMm > 0 ? Math.floor((opts.rollWidthCm * 10) / opts.swatchWidthMm) : 0;
  if (across === 0) return { across, rows: 0, metres: null };
  const rows = Math.ceil(Math.max(0, opts.books) / across);
  // Whole numbers first, one division last, to keep float error out of the rounding up.
  const raw =
    (rows * opts.swatchHeightMm * (100 + opts.wastePct) * (100 + opts.extraWastePct)) / 10_000_000;
  const tenths = Math.ceil(Math.round(raw * 10 * 1e6) / 1e6);
  return { across, rows, metres: tenths / 10 };
}
