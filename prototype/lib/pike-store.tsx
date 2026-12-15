'use client';

// The app's state: loaded from the JSON files in /data, kept in the browser's localStorage while
// you use the demo, and reset to the JSON files with "Reset demo data". There is no database.
// Prices are never stored here except the breakdown saved when a quote is sent.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { govUkBankHolidays, loadSeedState } from './data';
import {
  addDays,
  applyOverride,
  clearOverrides,
  countWorkingDays,
  formatDate,
  leadTimeBandFor,
  missingCosts,
  priceForQuote,
  priceQuote,
} from './engine';
import type {
  AppUser,
  Catalogue,
  Customer,
  CustomerAddress,
  CustomerFabric,
  NonWorkingDay,
  OverrideKey,
  PikeAppState,
  PriceListVersion,
  Quote,
  QuotePriceSnapshot,
  SwatchColour,
} from './pike-types';

export const STORAGE_KEY = 'pike-quote-builder-state-v2';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

/** What an action did: ok, or the reason it was refused. */
export interface ActionResult {
  ok: boolean;
  message: string;
}

interface PikeStoreContextValue {
  state: PikeAppState;
  hydrated: boolean;
  currentUser: AppUser;
  isAdmin: boolean;
  setCurrentUser: (userId: string) => void;
  userName: (userId: string | null | undefined) => string;

  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Quotes
  priceOf: (quote: Quote) => QuotePriceSnapshot;
  updateDraft: (quoteId: string, updater: (prev: Quote) => Quote) => void;
  setPriceOverride: (quoteId: string, key: OverrideKey, value: number | null) => void;
  clearPriceOverrides: (quoteId: string) => void;
  createQuote: (customerId?: string) => Quote;
  sendQuote: (quoteId: string) => ActionResult;
  acceptQuote: (quoteId: string) => ActionResult;
  declineQuote: (quoteId: string) => ActionResult;
  createRevision: (quoteId: string) => Quote | null;

  // Customers
  addCustomer: (customer: Omit<Customer, 'id' | 'fabrics' | 'addresses'>) => Customer;
  updateCustomer: (customerId: string, updater: (prev: Customer) => Customer) => void;
  addFabric: (customerId: string, fabric: Omit<CustomerFabric, 'id' | 'colours'>) => CustomerFabric;
  updateFabric: (customerId: string, fabricId: string, updater: (prev: CustomerFabric) => CustomerFabric) => void;
  addColour: (customerId: string, fabricId: string, colour: Omit<SwatchColour, 'id'>) => void;
  addAddress: (customerId: string, address: Omit<CustomerAddress, 'id'>) => CustomerAddress;
  updateAddress: (customerId: string, addressId: string, updater: (prev: CustomerAddress) => CustomerAddress) => void;

  // Admin: catalogue
  updateCatalogue: (updater: (prev: Catalogue) => Catalogue) => ActionResult;
  addNonWorkingDay: (day: Omit<NonWorkingDay, 'id'>) => ActionResult;
  removeNonWorkingDay: (id: string) => ActionResult;
  addGovUkBankHolidays: () => ActionResult;

  // Admin: price lists
  copyPriceListToDraft: (priceListId: string) => PriceListVersion | null;
  updateDraftPriceList: (priceListId: string, updater: (prev: PriceListVersion) => PriceListVersion) => ActionResult;
  approvePriceList: (priceListId: string) => ActionResult;
  deleteDraftPriceList: (priceListId: string) => ActionResult;

  resetDemoData: () => void;
}

const PikeStoreContext = createContext<PikeStoreContextValue | null>(null);

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19);
}

function isValidState(value: unknown): value is PikeAppState {
  const s = value as PikeAppState;
  return Boolean(
    s &&
      s.settings &&
      Array.isArray(s.users) &&
      s.catalogue &&
      Array.isArray(s.priceLists) &&
      Array.isArray(s.customers) &&
      Array.isArray(s.quotes),
  );
}

const NOT_ADMIN: ActionResult = { ok: false, message: 'Only an admin can change this. Switch user at the bottom of the menu.' };

export function PikeStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateRaw] = useState<PikeAppState>(loadSeedState);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Actions read the latest state from this ref so they can return what they created.
  const stateRef = useRef(state);
  const setState = useCallback((next: PikeAppState) => {
    stateRef.current = next;
    setStateRaw(next);
  }, []);
  const update = useCallback(
    (updater: (prev: PikeAppState) => PikeAppState) => setState(updater(stateRef.current)),
    [setState],
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Loading saved work from the browser after the first render is the point of this effect.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (isValidState(parsed)) setState(parsed);
      }
    } catch {
      // Corrupt saved state: keep the data from /data.
    }
    setHydrated(true);
  }, [setState]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the demo still works for this visit.
    }
  }, [state, hydrated]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.settings.currentUserId) ?? state.users[0],
    [state.users, state.settings.currentUserId],
  );
  const isAdmin = currentUser.role === 'admin';

  const userName = useCallback(
    (userId: string | null | undefined) => state.users.find((u) => u.id === userId)?.name ?? '—',
    [state.users],
  );

  const setCurrentUser = useCallback(
    (userId: string) => update((prev) => ({ ...prev, settings: { ...prev.settings, currentUserId: userId } })),
    [update],
  );

  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = newId('toast');
    setToasts((prev) => [...prev, { id, text, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4500);
  }, []);

  const me = useCallback(() => {
    const s = stateRef.current;
    return s.users.find((u) => u.id === s.settings.currentUserId) ?? s.users[0];
  }, []);
  const adminNow = useCallback(() => me().role === 'admin', [me]);

  // ------------------------------------------------------------ Quotes

  const priceOf = useCallback((quote: Quote) => priceForQuote(state, quote), [state]);

  const mapCustomer = useCallback(
    (customerId: string, fn: (c: Customer) => Customer) =>
      update((prev) => ({ ...prev, customers: prev.customers.map((c) => (c.id === customerId ? fn(c) : c)) })),
    [update],
  );

  const replaceQuote = useCallback(
    (quote: Quote) => update((prev) => ({ ...prev, quotes: prev.quotes.map((q) => (q.id === quote.id ? quote : q)) })),
    [update],
  );

  const updateDraft = useCallback(
    (quoteId: string, updater: (prev: Quote) => Quote) => {
      const quote = stateRef.current.quotes.find((q) => q.id === quoteId);
      if (!quote || quote.status !== 'draft') return;
      replaceQuote(updater(quote));
    },
    [replaceQuote],
  );

  const setPriceOverride = useCallback(
    (quoteId: string, key: OverrideKey, value: number | null) => {
      const s = stateRef.current;
      const quote = s.quotes.find((q) => q.id === quoteId);
      if (!quote) return;
      const next = applyOverride(quote, priceForQuote(s, quote), key, value, me().name, nowIso());
      if (next !== quote) replaceQuote(next);
    },
    [me, replaceQuote],
  );

  const clearPriceOverrides = useCallback(
    (quoteId: string) => {
      const s = stateRef.current;
      const quote = s.quotes.find((q) => q.id === quoteId);
      if (!quote || quote.status !== 'draft') return;
      replaceQuote(clearOverrides(quote, priceForQuote(s, quote), me().name, nowIso()));
    },
    [me, replaceQuote],
  );

  const createQuote = useCallback(
    (customerId?: string): Quote => {
      const s = stateRef.current;
      const today = s.settings.todayIso;
      const year = today.slice(0, 4);
      const nextYear = String(Number(year) + 1);
      // Quote numbers follow the year of the prices (PQ-2027-…), as in the seed data.
      const prefix = `PQ-${today >= `${year}-12-01` ? nextYear : year}-`;
      const highest = s.quotes
        .filter((q) => q.quoteNumber.startsWith(prefix))
        .map((q) => Number(q.quoteNumber.slice(prefix.length)))
        .reduce((a, b) => Math.max(a, b), 0);
      const quoteNumber = `${prefix}${String(highest + 1).padStart(4, '0')}`;
      const customer = s.customers.find((c) => c.id === customerId) ?? s.customers.find((c) => c.active)!;
      const address = customer.addresses.find((a) => a.active && a.isDefault) ?? customer.addresses.find((a) => a.active);
      const format = s.catalogue.bookFormats.find((f) => f.active && !f.isCustom)!;
      const shape = s.catalogue.swatchShapes.find((sh) => sh.active)!;
      const quote: Quote = {
        id: newId('q'),
        quoteNumber,
        revision: 1,
        customerId: customer.id,
        endUseId: s.catalogue.endUses.find((e) => e.active)?.id ?? '',
        customerReference: '',
        dateCreated: today,
        validUntil: '',
        dateRequired: addDays(today, 28),
        notes: '',
        bookFormatId: format.id,
        quantity: 100,
        swatchShapeId: shape.id,
        swatchWidthMm: 150,
        swatchHeightMm: 150,
        selectedColourIds: [],
        deliveries: address ? [{ addressId: address.id, books: 100 }] : [],
        priceOverrides: {},
        overrideLog: [],
        status: 'draft',
        createdBy: me().id,
      };
      update((prev) => ({ ...prev, quotes: [quote, ...prev.quotes] }));
      return quote;
    },
    [update, me],
  );

  const sendQuote = useCallback(
    (quoteId: string): ActionResult => {
      const s = stateRef.current;
      const quote = s.quotes.find((q) => q.id === quoteId);
      if (!quote || quote.status !== 'draft') return { ok: false, message: 'Only a draft can be sent.' };
      const customer = s.customers.find((c) => c.id === quote.customerId);
      const today = s.settings.todayIso;
      const snapshot = priceQuote({ quote, customer, catalogue: s.catalogue, priceLists: s.priceLists, pricingDate: today });
      if (!snapshot.canSend) return { ok: false, message: snapshot.blockers[0] ?? 'This quote cannot be sent yet.' };
      replaceQuote({
        ...quote,
        status: 'sent',
        sentAt: today,
        validUntil: addDays(today, s.settings.quoteValidityDays),
        lockedSnapshot: snapshot,
        lockedCustomerName: customer?.name,
      });
      return { ok: true, message: `${quote.quoteNumber} rev ${quote.revision} sent. Its price is now saved and locked.` };
    },
    [replaceQuote],
  );

  const acceptQuote = useCallback(
    (quoteId: string): ActionResult => {
      const s = stateRef.current;
      const quote = s.quotes.find((q) => q.id === quoteId);
      if (!quote || quote.status !== 'sent') return { ok: false, message: 'Only a sent quote can be accepted.' };
      const today = s.settings.todayIso;
      if (quote.validUntil && quote.validUntil < today) {
        return { ok: false, message: `This quote expired on ${formatDate(quote.validUntil)}. Make a new revision.` };
      }
      replaceQuote({ ...quote, status: 'accepted', acceptedAt: today });
      // The lead time may have shrunk while the customer decided: check the band again.
      const list = s.priceLists.find((l) => l.id === quote.lockedSnapshot?.priceListId);
      const days = countWorkingDays(today, quote.dateRequired, s.catalogue.nonWorkingDays).days;
      const band = list ? leadTimeBandFor(days, list.leadTimeBands) : null;
      const sentBand = quote.lockedSnapshot?.leadTimeBand ?? null;
      if (band?.band !== sentBand) {
        return {
          ok: true,
          message: `Accepted. The lead time is now ${band ? band.band : 'too short to quote'} (it was ${sentBand} when sent): the price stays as sent, so check the date with production.`,
        };
      }
      return { ok: true, message: `${quote.quoteNumber} rev ${quote.revision} accepted.` };
    },
    [replaceQuote],
  );

  const declineQuote = useCallback(
    (quoteId: string): ActionResult => {
      const quote = stateRef.current.quotes.find((q) => q.id === quoteId);
      if (!quote || quote.status !== 'sent') return { ok: false, message: 'Only a sent quote can be declined.' };
      replaceQuote({ ...quote, status: 'declined' });
      return { ok: true, message: `${quote.quoteNumber} rev ${quote.revision} marked as declined.` };
    },
    [replaceQuote],
  );

  const createRevision = useCallback(
    (quoteId: string): Quote | null => {
      const s = stateRef.current;
      const old = s.quotes.find((q) => q.id === quoteId);
      if (!old || !['sent', 'declined', 'expired'].includes(old.status)) return null;
      const latest = s.quotes
        .filter((q) => q.quoteNumber === old.quoteNumber)
        .reduce((max, q) => Math.max(max, q.revision), 0);
      const revision: Quote = {
        ...structuredClone(old),
        id: newId('q'),
        revision: latest + 1,
        replacesQuoteId: old.id,
        status: 'draft',
        dateCreated: s.settings.todayIso,
        validUntil: '',
        createdBy: me().id,
      };
      delete revision.sentAt;
      delete revision.acceptedAt;
      delete revision.lockedSnapshot;
      delete revision.lockedCustomerName;
      update((prev) => ({
        ...prev,
        quotes: [revision, ...prev.quotes.map((q) => (q.id === old.id ? { ...q, status: 'superseded' as const } : q))],
      }));
      return revision;
    },
    [update, me],
  );

  // ------------------------------------------------------------ Customers


  const addCustomer = useCallback(
    (customer: Omit<Customer, 'id' | 'fabrics' | 'addresses'>): Customer => {
      const created: Customer = { ...customer, id: newId('c'), fabrics: [], addresses: [] };
      update((prev) => ({ ...prev, customers: [...prev.customers, created] }));
      return created;
    },
    [update],
  );

  const updateCustomer = useCallback(
    (customerId: string, updater: (prev: Customer) => Customer) => mapCustomer(customerId, updater),
    [mapCustomer],
  );

  const addFabric = useCallback(
    (customerId: string, fabric: Omit<CustomerFabric, 'id' | 'colours'>): CustomerFabric => {
      const created: CustomerFabric = { ...fabric, id: newId(`${customerId}-fab`), colours: [] };
      mapCustomer(customerId, (c) => ({ ...c, fabrics: [...c.fabrics, created] }));
      return created;
    },
    [mapCustomer],
  );

  const updateFabric = useCallback(
    (customerId: string, fabricId: string, updater: (prev: CustomerFabric) => CustomerFabric) =>
      mapCustomer(customerId, (c) => ({ ...c, fabrics: c.fabrics.map((f) => (f.id === fabricId ? updater(f) : f)) })),
    [mapCustomer],
  );

  const addColour = useCallback(
    (customerId: string, fabricId: string, colour: Omit<SwatchColour, 'id'>) =>
      mapCustomer(customerId, (c) => ({
        ...c,
        fabrics: c.fabrics.map((f) =>
          f.id === fabricId ? { ...f, colours: [...f.colours, { ...colour, id: newId(`${fabricId}-col`) }] } : f,
        ),
      })),
    [mapCustomer],
  );

  const addAddress = useCallback(
    (customerId: string, address: Omit<CustomerAddress, 'id'>): CustomerAddress => {
      const created: CustomerAddress = { ...address, id: newId(`${customerId}-addr`) };
      mapCustomer(customerId, (c) => ({ ...c, addresses: [...c.addresses, created] }));
      return created;
    },
    [mapCustomer],
  );

  const updateAddress = useCallback(
    (customerId: string, addressId: string, updater: (prev: CustomerAddress) => CustomerAddress) =>
      mapCustomer(customerId, (c) => ({ ...c, addresses: c.addresses.map((a) => (a.id === addressId ? updater(a) : a)) })),
    [mapCustomer],
  );

  // ------------------------------------------------------------ Admin: catalogue

  const updateCatalogue = useCallback(
    (updater: (prev: Catalogue) => Catalogue): ActionResult => {
      if (!adminNow()) return NOT_ADMIN;
      update((prev) => ({ ...prev, catalogue: updater(prev.catalogue) }));
      return { ok: true, message: 'Saved.' };
    },
    [update, adminNow],
  );

  const addNonWorkingDay = useCallback(
    (day: Omit<NonWorkingDay, 'id'>): ActionResult => {
      if (!adminNow()) return NOT_ADMIN;
      if (stateRef.current.catalogue.nonWorkingDays.some((d) => d.day === day.day)) {
        return { ok: false, message: `${formatDate(day.day)} is already a non-working day.` };
      }
      update((prev) => ({
        ...prev,
        catalogue: {
          ...prev.catalogue,
          nonWorkingDays: [...prev.catalogue.nonWorkingDays, { ...day, id: `nwd-${day.day}` }].sort((a, b) =>
            a.day.localeCompare(b.day),
          ),
        },
      }));
      return { ok: true, message: `${formatDate(day.day)} added. Draft quotes are priced with it straight away.` };
    },
    [update, adminNow],
  );

  const removeNonWorkingDay = useCallback(
    (id: string): ActionResult => {
      if (!adminNow()) return NOT_ADMIN;
      update((prev) => ({
        ...prev,
        catalogue: { ...prev.catalogue, nonWorkingDays: prev.catalogue.nonWorkingDays.filter((d) => d.id !== id) },
      }));
      return { ok: true, message: 'Removed.' };
    },
    [update, adminNow],
  );

  const addGovUkBankHolidays = useCallback((): ActionResult => {
    if (!adminNow()) return NOT_ADMIN;
    const existing = new Set(stateRef.current.catalogue.nonWorkingDays.map((d) => d.day));
    const fresh = govUkBankHolidays().filter((d) => !existing.has(d.day) && d.day >= stateRef.current.settings.todayIso);
    if (fresh.length === 0) return { ok: true, message: 'Every bank holiday from the saved GOV.UK list is already here.' };
    update((prev) => ({
      ...prev,
      catalogue: {
        ...prev.catalogue,
        nonWorkingDays: [...prev.catalogue.nonWorkingDays, ...fresh.map((d) => ({ ...d, id: `nwd-${d.day}` }))].sort((a, b) =>
          a.day.localeCompare(b.day),
        ),
      },
    }));
    return { ok: true, message: `Added ${fresh.length} bank ${fresh.length === 1 ? 'holiday' : 'holidays'} from the GOV.UK list.` };
  }, [update, adminNow]);

  // ------------------------------------------------------------ Admin: price lists

  const copyPriceListToDraft = useCallback(
    (priceListId: string): PriceListVersion | null => {
      if (!adminNow()) return null;
      const s = stateRef.current;
      const source = s.priceLists.find((l) => l.id === priceListId);
      if (!source) return null;
      const draft: PriceListVersion = {
        ...structuredClone(source),
        id: newId('pl'),
        name: `Copy of ${source.name}`,
        validFrom: addDays(s.settings.todayIso, 1),
        status: 'draft',
        createdBy: me().id,
        approvedBy: null,
        approvedAt: null,
        notes: `Copied from ${source.name}.`,
      };
      draft.rules = draft.rules.map((r) => ({ ...r, id: newId('rule') }));
      draft.leadTimeBands = draft.leadTimeBands.map((b) => ({ ...b, id: newId('band') }));
      update((prev) => ({ ...prev, priceLists: [draft, ...prev.priceLists] }));
      return draft;
    },
    [update, me, adminNow],
  );

  const updateDraftPriceList = useCallback(
    (priceListId: string, updater: (prev: PriceListVersion) => PriceListVersion): ActionResult => {
      if (!adminNow()) return NOT_ADMIN;
      const list = stateRef.current.priceLists.find((l) => l.id === priceListId);
      if (!list || list.status !== 'draft') {
        return { ok: false, message: 'Only a draft price list can be changed. Copy it to a new draft first.' };
      }
      update((prev) => ({ ...prev, priceLists: prev.priceLists.map((l) => (l.id === priceListId ? updater(l) : l)) }));
      return { ok: true, message: 'Saved.' };
    },
    [update, adminNow],
  );

  const approvePriceList = useCallback(
    (priceListId: string): ActionResult => {
      if (!adminNow()) return NOT_ADMIN;
      const s = stateRef.current;
      const list = s.priceLists.find((l) => l.id === priceListId);
      if (!list || list.status !== 'draft') return { ok: false, message: 'Only a draft can be approved.' };
      if (list.createdBy === me().id) {
        return { ok: false, message: 'Another admin must approve this list: you created it.' };
      }
      if (list.validFrom < s.settings.todayIso) {
        return { ok: false, message: 'A price list cannot start in the past. Change "Valid from" first.' };
      }
      const missing = missingCosts(list, s.catalogue);
      if (missing.length > 0) return { ok: false, message: `Not complete yet: ${missing.join('; ')}.` };
      update((prev) => ({
        ...prev,
        priceLists: prev.priceLists.map((l) =>
          l.id === priceListId ? { ...l, status: 'live' as const, approvedBy: me().id, approvedAt: nowIso() } : l,
        ),
      }));
      return {
        ok: true,
        message: `${list.name} approved. Draft quotes use it from ${formatDate(list.validFrom)}; sent quotes keep their prices.`,
      };
    },
    [update, me, adminNow],
  );

  const deleteDraftPriceList = useCallback(
    (priceListId: string): ActionResult => {
      if (!adminNow()) return NOT_ADMIN;
      const list = stateRef.current.priceLists.find((l) => l.id === priceListId);
      if (!list || list.status !== 'draft') return { ok: false, message: 'Only a draft can be deleted.' };
      update((prev) => ({ ...prev, priceLists: prev.priceLists.filter((l) => l.id !== priceListId) }));
      return { ok: true, message: `${list.name} deleted.` };
    },
    [update, adminNow],
  );

  const resetDemoData = useCallback(() => {
    setState(loadSeedState());
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing saved to remove.
    }
  }, [setState]);

  const value: PikeStoreContextValue = {
    state,
    hydrated,
    currentUser,
    isAdmin,
    setCurrentUser,
    userName,
    toasts,
    pushToast,
    dismissToast,
    priceOf,
    updateDraft,
    setPriceOverride,
    clearPriceOverrides,
    createQuote,
    sendQuote,
    acceptQuote,
    declineQuote,
    createRevision,
    addCustomer,
    updateCustomer,
    addFabric,
    updateFabric,
    addColour,
    addAddress,
    updateAddress,
    updateCatalogue,
    addNonWorkingDay,
    removeNonWorkingDay,
    addGovUkBankHolidays,
    copyPriceListToDraft,
    updateDraftPriceList,
    approvePriceList,
    deleteDraftPriceList,
    resetDemoData,
  };

  return <PikeStoreContext.Provider value={value}>{children}</PikeStoreContext.Provider>;
}

export function usePikeStore(): PikeStoreContextValue {
  const ctx = useContext(PikeStoreContext);
  if (!ctx) throw new Error('usePikeStore must be used inside PikeStoreProvider');
  return ctx;
}
