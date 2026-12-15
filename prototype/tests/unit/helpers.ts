import { loadSeedState } from '@/lib/data';
import { priceQuote } from '@/lib/engine';
import type { PikeAppState, Quote } from '@/lib/pike-types';

export const WORKED_EXAMPLE_ID = 'q-2027-0001-r1';

export function seed(): PikeAppState {
  return loadSeedState();
}

export function workedExample(state = seed()): Quote {
  return structuredClone(state.quotes.find((q) => q.id === WORKED_EXAMPLE_ID)!);
}

export function price(state: PikeAppState, quote: Quote, pricingDate = '2026-12-14') {
  return priceQuote({
    quote,
    customer: state.customers.find((c) => c.id === quote.customerId),
    catalogue: state.catalogue,
    priceLists: state.priceLists,
    pricingDate,
  });
}

export function liveList(state: PikeAppState) {
  return state.priceLists.find((l) => l.id === 'pl-2027')!;
}
