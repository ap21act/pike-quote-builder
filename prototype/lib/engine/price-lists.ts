// Which price list applies, and whether a list is complete enough to go live.
import type { Catalogue, PriceListVersion, Rates } from '../pike-types';
import { addDays } from './dates';
import { RULE_MEASURES, RULE_OPERATORS } from './rules';

/**
 * The list a quote is priced with: the approved (live or retired) list with the latest
 * validFrom on or before the pricing date. Drafts are never used.
 */
export function priceListForDate(lists: PriceListVersion[], dateIso: string): PriceListVersion | null {
  const candidates = lists
    .filter((l) => l.status !== 'draft' && l.validFrom <= dateIso)
    .sort((a, b) => (a.validFrom < b.validFrom ? 1 : a.validFrom > b.validFrom ? -1 : 0));
  return candidates[0] ?? null;
}

export type PriceListDisplayStatus = 'Draft' | 'Live' | 'Scheduled' | 'Retired';

export function priceListDisplayStatus(
  list: PriceListVersion,
  lists: PriceListVersion[],
  todayIso: string,
): PriceListDisplayStatus {
  if (list.status === 'draft') return 'Draft';
  if (list.status === 'retired') return 'Retired';
  if (list.validFrom > todayIso) return 'Scheduled';
  return priceListForDate(lists, todayIso)?.id === list.id ? 'Live' : 'Retired';
}

/** The last day a list applies: the day before the next approved list starts. Null if open-ended. */
export function priceListValidTo(list: PriceListVersion, lists: PriceListVersion[]): string | null {
  const next = lists
    .filter((l) => l.status !== 'draft' && l.validFrom > list.validFrom)
    .sort((a, b) => (a.validFrom < b.validFrom ? -1 : 1))[0];
  return next ? addDays(next.validFrom, -1) : null;
}

const RATE_LABELS: Record<keyof Rates, string> = {
  labourPerHour: 'labour rate',
  machinePerHour: 'machine rate',
  setupMinutesPerColour: 'setup minutes per colour',
  labourSecondsPerSwatch: 'labour seconds per swatch',
  machineSecondsPerSwatch: 'machine seconds per swatch',
  markupPct: 'markup',
  handlingPerDelivery: 'handling per delivery',
  handlingPerUnit: 'handling per book',
};

export function rateLabel(key: keyof Rates): string {
  return RATE_LABELS[key];
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Everything a list is missing before it can go live. The price per metre may be empty:
 * that only matters for a quote where Pike supplies that fabric type.
 */
export function missingCosts(list: PriceListVersion, catalogue: Catalogue): string[] {
  const missing: string[] = [];
  for (const key of Object.keys(RATE_LABELS) as Array<keyof Rates>) {
    if (!isNumber(list.rates?.[key])) missing.push(`Rates: ${RATE_LABELS[key]}`);
  }
  for (const type of catalogue.fabricTypes.filter((t) => t.active)) {
    const cost = list.fabricTypeCosts.find((c) => c.fabricTypeId === type.id);
    if (!cost || !isNumber(cost.handlingFactor) || !isNumber(cost.wastePct)) {
      missing.push(`Fabric types: ${type.name}`);
    }
  }
  for (const format of catalogue.bookFormats.filter((f) => f.active)) {
    const cost = list.formatCosts.find((c) => c.formatId === format.id);
    if (!cost || !isNumber(cost.unitCost) || !isNumber(cost.assemblyMinutes) || !isNumber(cost.setupCharge)) {
      missing.push(`Book formats: ${format.name}`);
    }
  }
  for (const shape of catalogue.swatchShapes.filter((s) => s.active)) {
    const cost = list.shapeCosts.find((c) => c.shapeId === shape.id);
    if (!cost || !isNumber(cost.timeFactor) || !isNumber(cost.extraWastePct) || !isNumber(cost.toolingCharge)) {
      missing.push(`Swatch shapes: ${shape.name}`);
    }
  }
  for (const zone of catalogue.shippingZones.filter((z) => z.active)) {
    const rate = list.shippingRates.find((r) => r.zoneId === zone.id);
    if (!rate || !isNumber(rate.chargePerDelivery) || !isNumber(rate.chargePerUnit)) {
      missing.push(`Shipping zones: ${zone.name}`);
    }
  }
  if (list.leadTimeBands.length === 0) missing.push('Lead-time bands: at least one band');
  for (const band of list.leadTimeBands) {
    if (!band.band || !isNumber(band.minWorkingDays) || !isNumber(band.surchargePct)) {
      missing.push(`Lead-time bands: ${band.band || 'a band with no name'}`);
    }
  }
  for (const rule of list.rules) {
    const problem = ruleProblem(rule);
    if (problem) missing.push(`Rules: ${rule.code || 'a rule with no code'} (${problem})`);
  }
  return missing;
}

/** What is wrong with a rule's data, or null if it can be checked. */
export function ruleProblem(rule: PriceListVersion['rules'][number]): string | null {
  if (!rule.code) return 'no code';
  if (!(rule.measure in RULE_MEASURES)) return `unknown measure "${rule.measure}"`;
  if (!(rule.operator in RULE_OPERATORS)) return `unknown comparison "${rule.operator}"`;
  if (rule.limitMeasure !== null && !(rule.limitMeasure in RULE_MEASURES)) {
    return `unknown measure "${rule.limitMeasure}"`;
  }
  if (rule.limitMeasure === null && !isNumber(rule.limit)) return 'no limit';
  if (rule.action === 'adjust_price' && !isNumber(rule.adjustmentPct)) return 'no adjustment';
  if (!['warn', 'block', 'adjust_price'].includes(rule.action)) return `unknown action "${rule.action}"`;
  if (!rule.message) return 'no message';
  return null;
}
