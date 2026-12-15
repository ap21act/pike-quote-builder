// Loads the demo data from /data. These JSON files are the whole "database": edit them and
// reload, or use Reset demo data in the app to throw away changes saved in the browser.
import catalogue from '../data/catalogue.json';
import customers from '../data/customers.json';
import priceLists from '../data/price-lists.json';
import quotes from '../data/quotes.json';
import settings from '../data/settings.json';
import users from '../data/users.json';
import bankHolidays from '../data/bank-holidays-england-and-wales.json';
import type { NonWorkingDay, PikeAppState } from './pike-types';

export function loadSeedState(): PikeAppState {
  // structuredClone so the app never edits the imported JSON objects themselves.
  return structuredClone({
    settings,
    users,
    catalogue,
    priceLists,
    customers,
    quotes,
  }) as PikeAppState;
}

/** The GOV.UK bank holidays (England and Wales) saved in data/, as non-working days. */
export function govUkBankHolidays(): Array<Omit<NonWorkingDay, 'id'>> {
  return bankHolidays.events.map((e) => ({ day: e.date, reason: 'bank_holiday' as const, description: e.title }));
}
