// Working-day arithmetic on YYYY-MM-DD strings, in UTC so the local time zone never shifts a day.
import type { NonWorkingDay } from '../pike-types';

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string | undefined | null): value is string {
  if (!value || !ISO_DATE.test(value)) return false;
  return !Number.isNaN(isoToUtc(value));
}

export function isoToUtc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function utcToIso(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return utcToIso(isoToUtc(iso) + days * DAY_MS);
}

export function isWeekend(iso: string): boolean {
  const day = new Date(isoToUtc(iso)).getUTCDay();
  return day === 0 || day === 6;
}

export interface WorkingDayCount {
  days: number;
  /** Non-working weekdays inside the range, in date order. */
  skipped: NonWorkingDay[];
}

/**
 * Working days after `fromIso` up to and including `toIso`, skipping weekends and the
 * non-working days. 14 Dec 2026 to 4 Jan 2027 is 12 (docs/pricing-model.md, worked example).
 * A date on or before `fromIso` gives 0.
 */
export function countWorkingDays(
  fromIso: string,
  toIso: string,
  nonWorkingDays: NonWorkingDay[],
): WorkingDayCount {
  const closed = new Map(nonWorkingDays.map((d) => [d.day, d]));
  const skipped: NonWorkingDay[] = [];
  let days = 0;
  for (let t = isoToUtc(fromIso) + DAY_MS; t <= isoToUtc(toIso); t += DAY_MS) {
    const iso = utcToIso(t);
    if (isWeekend(iso)) continue;
    const closure = closed.get(iso);
    if (closure) {
      skipped.push(closure);
      continue;
    }
    days += 1;
  }
  return { days, skipped };
}

const longDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });

/** '14 Dec 2026' */
export function formatDate(iso: string | undefined | null): string {
  if (!isIsoDate(iso)) return '—';
  return longDate.format(isoToUtc(iso));
}

/** '25 Dec' */
export function formatShortDate(iso: string): string {
  return shortDate.format(isoToUtc(iso));
}

/** 'Monday' */
export function weekdayName(iso: string): string {
  return weekday.format(isoToUtc(iso));
}

/** '25 Dec, 28 Dec and 1 Jan' */
export function listDates(isos: string[]): string {
  const parts = isos.map(formatShortDate);
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}
