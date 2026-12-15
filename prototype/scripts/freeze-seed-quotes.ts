// Saves the price breakdown of every seed quote that has been sent, as the app does when a
// quote is sent. Run after changing data/ (npm run data:freeze); the tests check they match.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadSeedState } from '../lib/data';
import { formatMoney, priceQuote } from '../lib/engine';
import type { Quote } from '../lib/pike-types';

const state = loadSeedState();
const file = join(__dirname, '..', 'data', 'quotes.json');
const quotes = JSON.parse(readFileSync(file, 'utf8')) as Quote[];

for (const quote of quotes) {
  if (quote.status === 'draft') {
    delete quote.lockedSnapshot;
    delete quote.lockedCustomerName;
    continue;
  }
  if (!quote.sentAt) throw new Error(`${quote.quoteNumber} rev ${quote.revision} is ${quote.status} but has no sentAt`);
  const customer = state.customers.find((c) => c.id === quote.customerId);
  const snapshot = priceQuote({
    quote,
    customer,
    catalogue: state.catalogue,
    priceLists: state.priceLists,
    pricingDate: quote.sentAt,
  });
  if (!snapshot.canSend) {
    throw new Error(`${quote.quoteNumber} rev ${quote.revision} could not have been sent: ${snapshot.blockers.join(' ')}`);
  }
  quote.lockedSnapshot = snapshot;
  quote.lockedCustomerName = customer?.name;
  console.log(
    `${quote.quoteNumber} rev ${quote.revision}  ${quote.status.padEnd(10)} ${snapshot.priceListName.padEnd(12)} ` +
      `${(snapshot.leadTimeBand ?? '-').padEnd(9)} ${formatMoney(snapshot.totalExclVat)}`,
  );
}

writeFileSync(file, JSON.stringify(quotes, null, 2) + '\n');
