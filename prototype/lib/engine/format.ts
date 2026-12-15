// Rounding and display helpers. No pricing data here.

/** Rounds to the penny. toPrecision first removes float noise such as 2307.1590000000001. */
export function roundPenny(value: number): number {
  return Math.round(Number((value * 100).toPrecision(15))) / 100;
}

const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

export function formatMoney(value: number): string {
  return money.format(value);
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits }).format(value);
}

/** '+10%', '0%', '-5%' */
export function formatSignedPct(value: number): string {
  if (value > 0) return `+${formatNumber(value)}%`;
  return `${formatNumber(value)}%`;
}

export function formatMetres(value: number): string {
  return `${value.toFixed(1)} m`;
}
