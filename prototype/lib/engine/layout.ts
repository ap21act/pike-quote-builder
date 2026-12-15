// How many swatches fit in a book (docs/pricing-model.md, section 1).
import type { BookFormatConfig } from '../pike-types';

export interface PageFit {
  pageWidthMm: number;
  pageHeightMm: number;
  /** True for a custom format with no page size entered yet. */
  sizeMissing: boolean;
  cols: number;
  rows: number;
  perPage: number;
  pages: number;
  /** Swatches that fit = columns × rows × pages. */
  capacity: number;
  /** At least one swatch fits on a page. */
  fitsOnPage: boolean;
}

function fitAlong(page: number, marginA: number, marginB: number, gap: number, swatch: number): number {
  if (!(swatch > 0) || !(page > 0)) return 0;
  // n swatches need n − 1 gaps, so the gap is added once on top.
  return Math.max(0, Math.floor((page - marginA - marginB + gap) / (swatch + gap)));
}

export function pageFit(
  format: BookFormatConfig,
  swatchWidthMm: number,
  swatchHeightMm: number,
  customPageWidthMm?: number,
  customPageHeightMm?: number,
): PageFit {
  const pageWidthMm = format.isCustom ? customPageWidthMm ?? 0 : format.pageWidthMm;
  const pageHeightMm = format.isCustom ? customPageHeightMm ?? 0 : format.pageHeightMm;
  const sizeMissing = format.isCustom && !(pageWidthMm > 0 && pageHeightMm > 0);
  const cols = fitAlong(pageWidthMm, format.marginLeftMm, format.marginRightMm, format.gapColMm, swatchWidthMm);
  const rows = fitAlong(pageHeightMm, format.marginTopMm, format.marginBottomMm, format.gapRowMm, swatchHeightMm);
  const perPage = cols * rows;
  return {
    pageWidthMm,
    pageHeightMm,
    sizeMissing,
    cols,
    rows,
    perPage,
    pages: format.pages,
    capacity: perPage * format.pages,
    fitsOnPage: perPage > 0,
  };
}

export function describeLayout(format: BookFormatConfig, fit: PageFit): string {
  const col = fit.cols === 1 ? 'column' : 'columns';
  const row = fit.rows === 1 ? 'row' : 'rows';
  return `${format.code} layout: ${fit.cols} ${col} × ${fit.rows} ${row} per page × ${fit.pages} pages`;
}
