// Prices typed over the engine's figures. Each change is logged with who made it and when.
import type { OverrideKey, Quote, QuotePriceSnapshot } from '../pike-types';
import { OVERRIDE_LABELS } from './price-quote';

/** The value the quote uses now for a key: the override if there is one, else the engine's. */
export function currentValue(snapshot: QuotePriceSnapshot, key: OverrideKey): number {
  if (key === 'markupPct') return snapshot.markupPct;
  return snapshot.lines.find((l) => l.key === key)?.value ?? 0;
}

/**
 * Sets (a number) or removes (null) one override and appends a log entry. Returns the quote
 * unchanged when nothing would change. Only drafts can be changed.
 */
export function applyOverride(
  quote: Quote,
  snapshot: QuotePriceSnapshot,
  key: OverrideKey,
  value: number | null,
  by: string,
  at: string,
): Quote {
  if (quote.status !== 'draft') return quote;
  const had = typeof quote.priceOverrides[key] === 'number';
  const from = currentValue(snapshot, key);
  if (value === null && !had) return quote;
  if (value !== null && (!Number.isFinite(value) || (had && quote.priceOverrides[key] === value))) return quote;

  const priceOverrides = { ...quote.priceOverrides };
  if (value === null) delete priceOverrides[key];
  else priceOverrides[key] = value;

  return {
    ...quote,
    priceOverrides,
    overrideLog: [...quote.overrideLog, { key, label: OVERRIDE_LABELS[key], from, to: value, by, at }],
  };
}

/** Removes every override, logging each removal. */
export function clearOverrides(quote: Quote, snapshot: QuotePriceSnapshot, by: string, at: string): Quote {
  return (Object.keys(quote.priceOverrides) as OverrideKey[]).reduce(
    (q, key) => applyOverride(q, snapshot, key, null, by, at),
    quote,
  );
}
