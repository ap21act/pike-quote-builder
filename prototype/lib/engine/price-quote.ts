// The pricing engine: docs/pricing-model.md, line by line, for one quote item.
// Pure: it reads only what it is given and holds no prices of its own.
import type {
  Catalogue,
  Customer,
  CustomerFabric,
  DeliveryCharge,
  FabricToSend,
  LeadTimeBandConfig,
  OverrideKey,
  PikeAppState,
  PriceLine,
  PriceListVersion,
  Quote,
  QuotePriceOverrides,
  QuotePriceSnapshot,
  Rates,
  SwatchColour,
} from '../pike-types';
import { countWorkingDays, formatDate, isIsoDate, listDates } from './dates';
import { fabricMetresPerColour } from './fabric';
import { formatMoney, formatSignedPct, roundPenny } from './format';
import { describeLayout, pageFit } from './layout';
import { priceListForDate, rateLabel } from './price-lists';
import { evaluateRules } from './rules';

/** A cost the price list should have but does not. Stops the engine with a clear message. */
export class PricingError extends Error {}

export const OVERRIDE_LABELS: Record<OverrideKey, string> = {
  setup: '1. Setup',
  labour: '2. Swatch labour',
  machine: '3. Machine time',
  materials: '4. Book materials',
  assembly: '5. Assembly',
  format: '6. Format charge',
  tooling: '7. Shape tooling',
  fabric: '8. Fabric',
  lead: 'Lead time',
  rules: 'Rule adjustments',
  markupPct: 'Markup %',
  shipping: 'Shipping and handling',
};

export interface PriceQuoteInput {
  quote: Quote;
  customer: Customer | undefined;
  catalogue: Catalogue;
  priceLists: PriceListVersion[];
  /** Today for a draft; the send date once sent. */
  pricingDate: string;
}

/** The band with the highest minimum the working days still meet, or null (quote blocked). */
export function leadTimeBandFor(workingDays: number, bands: LeadTimeBandConfig[]): LeadTimeBandConfig | null {
  return (
    [...bands]
      .sort((a, b) => b.minWorkingDays - a.minWorkingDays)
      .find((band) => workingDays >= band.minWorkingDays) ?? null
  );
}

export function pricingDateFor(quote: Quote, todayIso: string): string {
  return quote.status !== 'draft' && quote.sentAt ? quote.sentAt : todayIso;
}

/** The price to show for a quote: its saved copy once sent, otherwise a fresh calculation. */
export function priceForQuote(state: PikeAppState, quote: Quote): QuotePriceSnapshot {
  if (quote.status !== 'draft' && quote.lockedSnapshot) return quote.lockedSnapshot;
  return priceQuote({
    quote,
    customer: state.customers.find((c) => c.id === quote.customerId),
    catalogue: state.catalogue,
    priceLists: state.priceLists,
    pricingDate: pricingDateFor(quote, state.settings.todayIso),
  });
}

function overrideValue(overrides: QuotePriceOverrides, key: OverrideKey): number | undefined {
  const value = overrides[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function requireRate(list: PriceListVersion, key: keyof Rates): number {
  const value = list.rates?.[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new PricingError(`${list.name} has no ${rateLabel(key)}. An admin must add it before quotes can be priced.`);
  }
  return value;
}

function emptySnapshot(pricingDate: string, list: PriceListVersion | null, blockers: string[]): QuotePriceSnapshot {
  return {
    pricedOn: pricingDate,
    priceListId: list?.id ?? '',
    priceListName: list?.name ?? '',
    setup: 0,
    labour: 0,
    machine: 0,
    materials: 0,
    assembly: 0,
    formatCharge: 0,
    tooling: 0,
    fabricCost: 0,
    productionCost: 0,
    leadTimeCost: 0,
    leadTimeBand: null,
    leadTimeSurchargePct: 0,
    leadTimeExplanation: '',
    ruleAdjustments: 0,
    ruleAdjustmentPcts: [],
    markupPct: 0,
    markupAmount: 0,
    priceBeforeShipping: 0,
    shippingCost: 0,
    totalExclVat: 0,
    perBook: 0,
    lines: [],
    overriddenKeys: [],
    selectedSwatchCount: 0,
    pikeSwatchCount: 0,
    bookCapacity: 0,
    layoutText: '',
    activeAddressCount: 0,
    deliveredBooks: 0,
    workingDaysCount: 0,
    deliveries: [],
    fabricToSend: [],
    ruleResults: [],
    blockers,
    warnings: [],
    canSend: false,
  };
}

export function priceQuote(input: PriceQuoteInput): QuotePriceSnapshot {
  const list = priceListForDate(input.priceLists, input.pricingDate);
  if (!list) {
    return emptySnapshot(input.pricingDate, null, [
      `No approved price list is valid on ${formatDate(input.pricingDate)}.`,
    ]);
  }
  try {
    return calculate(input, list);
  } catch (error) {
    if (error instanceof PricingError) return emptySnapshot(input.pricingDate, list, [error.message]);
    throw error;
  }
}

interface FabricGroup {
  fabric: CustomerFabric;
  colours: SwatchColour[];
}

function calculate(input: PriceQuoteInput, list: PriceListVersion): QuotePriceSnapshot {
  const { quote, customer, catalogue, pricingDate } = input;
  const blockers: string[] = [];
  const warnings: string[] = [];
  const overrides = quote.priceOverrides ?? {};

  if (!customer) throw new PricingError('Choose a customer for this quote.');

  const format = catalogue.bookFormats.find((f) => f.id === quote.bookFormatId);
  if (!format) throw new PricingError('Choose a book format.');
  const shape = catalogue.swatchShapes.find((s) => s.id === quote.swatchShapeId);
  if (!shape) throw new PricingError('Choose a swatch shape.');

  const formatCost = list.formatCosts.find((c) => c.formatId === format.id);
  if (!formatCost) throw new PricingError(`${list.name} has no costs for the ${format.name}.`);
  const shapeCost = list.shapeCosts.find((c) => c.shapeId === shape.id);
  if (!shapeCost) throw new PricingError(`${list.name} has no costs for the ${shape.name.toLowerCase()} shape.`);

  const L = requireRate(list, 'labourPerHour');
  const M = requireRate(list, 'machinePerHour');
  const ts = requireRate(list, 'setupMinutesPerColour');
  const tl = requireRate(list, 'labourSecondsPerSwatch');
  const tm = requireRate(list, 'machineSecondsPerSwatch');
  const listMarkupPct = requireRate(list, 'markupPct');
  const handlingPerDelivery = requireRate(list, 'handlingPerDelivery');
  const handlingPerUnit = requireRate(list, 'handlingPerUnit');

  const Q = Math.max(0, Math.floor(quote.quantity || 0));
  const g = shapeCost.timeFactor;

  // Swatches: every colour must be one of this customer's own fabrics (checked again here, not
  // only on screen). One distinct swatch per colour.
  const groups = new Map<string, FabricGroup>();
  for (const colourId of new Set(quote.selectedColourIds)) {
    const fabric = customer.fabrics.find((f) => f.colours.some((c) => c.id === colourId));
    const colour = fabric?.colours.find((c) => c.id === colourId);
    if (!fabric || !colour) {
      blockers.push(`A chosen colour is not one of ${customer.name}'s fabrics. Remove it and choose again.`);
      continue;
    }
    const group = groups.get(fabric.id) ?? { fabric, colours: [] };
    group.colours.push(colour);
    groups.set(fabric.id, group);
  }
  const N = [...groups.values()].reduce((sum, g2) => sum + g2.colours.length, 0);

  // Fit check (section 1).
  const fit = pageFit(format, quote.swatchWidthMm, quote.swatchHeightMm, quote.customPageWidthMm, quote.customPageHeightMm);

  // Production cost lines 1 to 8 (section 2), each rounded to the penny.
  let labourSeconds = 0;
  let fabricCharge = 0;
  let pikeSwatchCount = 0;
  const fabricToSend: FabricToSend[] = [];
  for (const { fabric, colours } of groups.values()) {
    const type = catalogue.fabricTypes.find((t) => t.id === fabric.fabricTypeId);
    const typeName = type?.name ?? fabric.fabricTypeId;
    const typeCost = list.fabricTypeCosts.find((c) => c.fabricTypeId === fabric.fabricTypeId);
    if (!typeCost) throw new PricingError(`${list.name} has no costs for ${typeName.toLowerCase()}, the fabric type of ${fabric.name}.`);
    labourSeconds += Q * colours.length * tl * typeCost.handlingFactor * g;

    const fabricMetres = fabricMetresPerColour({
      rollWidthCm: fabric.rollWidthCm,
      swatchWidthMm: quote.swatchWidthMm,
      swatchHeightMm: quote.swatchHeightMm,
      books: Q,
      wastePct: typeCost.wastePct,
      extraWastePct: shapeCost.extraWastePct,
    });
    if (fabricMetres.metres === null) {
      blockers.push(`The swatch is wider than the ${fabric.name} roll (${fabric.rollWidthCm} cm).`);
    }
    const metres = fabricMetres.metres ?? 0;
    let charge = 0;
    if (fabric.suppliedBy === 'pike') {
      pikeSwatchCount += colours.length;
      if (typeCost.pricePerMetre === null || typeCost.pricePerMetre === undefined) {
        throw new PricingError(
          `${fabric.name} is supplied by Pike, but ${list.name} has no price per metre for ${typeName.toLowerCase()}.`,
        );
      }
      charge = metres * colours.length * typeCost.pricePerMetre;
      fabricCharge += charge;
    }
    fabricToSend.push({
      fabricId: fabric.id,
      fabricName: fabric.name,
      fabricTypeName: typeName,
      suppliedBy: fabric.suppliedBy,
      colours: colours.length,
      metresPerColour: metres,
      totalMetres: Math.round(metres * colours.length * 10) / 10,
      charge: roundPenny(charge),
    });
  }

  const computed: Record<'setup' | 'labour' | 'machine' | 'materials' | 'assembly' | 'format' | 'tooling' | 'fabric', number> = {
    setup: roundPenny(((N * ts) / 60) * L),
    labour: roundPenny((labourSeconds / 3600) * L),
    machine: roundPenny(((Q * N * tm * g) / 3600) * M),
    materials: roundPenny(Q * formatCost.unitCost),
    assembly: roundPenny(((Q * formatCost.assemblyMinutes) / 60) * L),
    format: roundPenny(formatCost.setupCharge),
    tooling: roundPenny(shapeCost.toolingCharge),
    fabric: roundPenny(fabricCharge),
  };

  const lines: PriceLine[] = [];
  const applyLine = (key: OverrideKey, value: number): number => {
    const override = overrideValue(overrides, key);
    const final = override === undefined ? value : roundPenny(override);
    lines.push({ key, label: OVERRIDE_LABELS[key], computed: value, value: final, overridden: override !== undefined });
    return final;
  };

  const setup = applyLine('setup', computed.setup);
  const labour = applyLine('labour', computed.labour);
  const machine = applyLine('machine', computed.machine);
  const materials = applyLine('materials', computed.materials);
  const assembly = applyLine('assembly', computed.assembly);
  const formatCharge = applyLine('format', computed.format);
  const tooling = applyLine('tooling', computed.tooling);
  const fabricCost = applyLine('fabric', computed.fabric);
  const C = roundPenny(setup + labour + machine + materials + assembly + formatCharge + tooling + fabricCost);

  // Lead time: working days after the pricing date up to the date required.
  let workingDays = 0;
  let band: LeadTimeBandConfig | null = null;
  let leadTimeExplanation = '';
  if (!isIsoDate(quote.dateRequired)) {
    blockers.push('Enter the date required.');
  } else {
    const count = countWorkingDays(pricingDate, quote.dateRequired, catalogue.nonWorkingDays);
    workingDays = count.days;
    band = leadTimeBandFor(workingDays, list.leadTimeBands);
    const skipping = count.skipped.length
      ? `skipping weekends and the non-working days on ${listDates(count.skipped.map((d) => d.day))}`
      : 'skipping weekends';
    const days = `${workingDays} working ${workingDays === 1 ? 'day' : 'days'} from ${formatDate(pricingDate)}, ${skipping}`;
    if (band) {
      leadTimeExplanation = `${days} → ${band.band} band, ${formatSignedPct(band.surchargePct)}`;
    } else {
      const shortest = Math.min(...list.leadTimeBands.map((b) => b.minWorkingDays));
      leadTimeExplanation = `${days}. The shortest lead time quoted is ${shortest} working days.`;
      blockers.push(
        `The date required is only ${workingDays} working ${workingDays === 1 ? 'day' : 'days'} away; ` +
          `the shortest lead time quoted is ${shortest} working days. Choose a later date.`,
      );
    }
  }
  const s = band?.surchargePct ?? 0;
  const leadTimeCost = applyLine('lead', roundPenny((C * s) / 100));

  // Rules, checked per item from the price list's data.
  const deliveredByAddress = new Map<string, number>();
  for (const d of quote.deliveries) {
    const books = Math.max(0, Math.floor(d.books || 0));
    if (books > 0) deliveredByAddress.set(d.addressId, (deliveredByAddress.get(d.addressId) ?? 0) + books);
  }
  const deliveredBooks = [...deliveredByAddress.values()].reduce((a, b) => a + b, 0);

  const ruleResults = evaluateRules(list.rules, {
    books: Q,
    distinct_swatches: N,
    book_capacity: fit.capacity,
    swatch_fits_page: fit.fitsOnPage ? 1 : 0,
    delivered_books: deliveredBooks,
    custom_size_missing: fit.sizeMissing ? 1 : 0,
    working_days: workingDays,
    pike_supplied_colours: pikeSwatchCount,
  });
  const ruleAdjustmentPcts: number[] = [];
  for (const result of ruleResults) {
    if (!result.applies) continue;
    if (result.action === 'block') blockers.push(result.message);
    if (result.action === 'warn') warnings.push(result.message);
    if (result.action === 'adjust_price' && result.adjustmentPct !== null) {
      ruleAdjustmentPcts.push(result.adjustmentPct);
      warnings.push(result.message);
    }
  }
  const ruleFactor = ruleAdjustmentPcts.reduce((product, r) => product * (1 + r / 100), 1);
  const ruleAdjustments = applyLine('rules', roundPenny((C + leadTimeCost) * (ruleFactor - 1)));

  // Markup on cost: P = C × (1 + s) × Π(1 + r) × (1 + k), with each step rounded.
  const markupOverride = overrideValue(overrides, 'markupPct');
  const markupPct = markupOverride ?? listMarkupPct;
  const markupAmount = roundPenny(((C + leadTimeCost + ruleAdjustments) * markupPct) / 100);
  const priceBeforeShipping = roundPenny(C + leadTimeCost + ruleAdjustments + markupAmount);

  // Shipping and handling per address, at cost, after the markup.
  const deliveries: DeliveryCharge[] = [];
  for (const [addressId, books] of deliveredByAddress) {
    const address = customer.addresses.find((a) => a.id === addressId);
    if (!address) {
      blockers.push(`A delivery address is not one of ${customer.name}'s addresses. Remove it and choose again.`);
      continue;
    }
    const zone = catalogue.shippingZones.find((z) => z.id === address.zoneId);
    const rate = list.shippingRates.find((r) => r.zoneId === address.zoneId);
    if (!zone || !rate) {
      throw new PricingError(`${list.name} has no shipping rate for ${address.label}'s zone (${zone?.name ?? address.zoneId}).`);
    }
    const shipping = roundPenny(rate.chargePerDelivery + books * rate.chargePerUnit);
    const handling = roundPenny(handlingPerDelivery + books * handlingPerUnit);
    deliveries.push({
      addressId,
      label: address.label,
      zoneId: zone.id,
      zoneName: zone.name,
      books,
      shipping,
      handling,
      total: roundPenny(shipping + handling),
    });
  }
  const shippingCost = applyLine('shipping', roundPenny(deliveries.reduce((sum, d) => sum + d.total, 0)));

  const totalExclVat = roundPenny(priceBeforeShipping + shippingCost);
  const perBook = Q > 0 ? roundPenny(totalExclVat / Q) : 0;

  const overriddenKeys = (Object.keys(OVERRIDE_LABELS) as OverrideKey[]).filter(
    (key) => overrideValue(overrides, key) !== undefined,
  );
  if (overriddenKeys.length > 0) {
    const changed = lines
      .filter((l) => l.overridden)
      .map((l) => `${l.label} ${formatMoney(l.computed)} → ${formatMoney(l.value)}`);
    if (markupOverride !== undefined) changed.push(`Markup ${listMarkupPct}% → ${markupOverride}%`);
    warnings.push(`Changed by hand: ${changed.join('; ')}.`);
  }

  return {
    pricedOn: pricingDate,
    priceListId: list.id,
    priceListName: list.name,
    setup,
    labour,
    machine,
    materials,
    assembly,
    formatCharge,
    tooling,
    fabricCost,
    productionCost: C,
    leadTimeCost,
    leadTimeBand: band?.band ?? null,
    leadTimeSurchargePct: s,
    leadTimeExplanation,
    ruleAdjustments,
    ruleAdjustmentPcts,
    markupPct,
    markupAmount,
    priceBeforeShipping,
    shippingCost,
    totalExclVat,
    perBook,
    lines,
    overriddenKeys,
    selectedSwatchCount: N,
    pikeSwatchCount,
    bookCapacity: fit.capacity,
    layoutText: describeLayout(format, fit),
    activeAddressCount: deliveries.length,
    deliveredBooks,
    workingDaysCount: workingDays,
    deliveries,
    fabricToSend,
    ruleResults,
    blockers,
    warnings,
    canSend: blockers.length === 0,
  };
}
