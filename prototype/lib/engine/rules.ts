// Rules are data (price list → rules). The engine only knows how to measure a quote item and
// compare; the limit, action, adjustment and message all come from the price list.
import type { QuoteRule, RuleMeasure, RuleOperator, RuleResult } from '../pike-types';
import { formatNumber } from './format';

export type RuleMeasures = Record<RuleMeasure, number>;

export const RULE_MEASURES: Record<RuleMeasure, { label: string; describe: (value: number) => string }> = {
  books: { label: 'Books in the item', describe: (v) => `${formatNumber(v)} books` },
  distinct_swatches: { label: 'Distinct swatches', describe: (v) => `${formatNumber(v)} distinct swatches` },
  book_capacity: { label: 'Swatches that fit in the book', describe: (v) => `${formatNumber(v)} fit in the book` },
  swatch_fits_page: {
    label: 'Swatch fits on a page (1 yes, 0 no)',
    describe: (v) => (v ? 'yes' : 'no'),
  },
  delivered_books: { label: 'Books allocated to deliveries', describe: (v) => `${formatNumber(v)} allocated to deliveries` },
  custom_size_missing: {
    label: 'Custom page size missing (1 yes, 0 no)',
    describe: (v) => (v ? 'page size not entered' : 'page size known'),
  },
  working_days: { label: 'Working days to the date required', describe: (v) => `${formatNumber(v)} working days` },
  pike_supplied_colours: {
    label: 'Colours Pike supplies the fabric for',
    describe: (v) => `${formatNumber(v)} colours supplied by Pike`,
  },
};

export const RULE_OPERATORS: Record<RuleOperator, { symbol: string; test: (a: number, b: number) => boolean }> = {
  lt: { symbol: '<', test: (a, b) => a < b },
  lte: { symbol: '≤', test: (a, b) => a <= b },
  gt: { symbol: '>', test: (a, b) => a > b },
  gte: { symbol: '≥', test: (a, b) => a >= b },
  eq: { symbol: '=', test: (a, b) => a === b },
  neq: { symbol: '≠', test: (a, b) => a !== b },
};

/** 'books < 50' or 'distinct swatches > book capacity' */
export function describeCondition(rule: QuoteRule): string {
  const left = RULE_MEASURES[rule.measure]?.label ?? rule.measure;
  const op = RULE_OPERATORS[rule.operator]?.symbol ?? rule.operator;
  const right = rule.limitMeasure
    ? RULE_MEASURES[rule.limitMeasure]?.label ?? rule.limitMeasure
    : formatNumber(rule.limit ?? NaN);
  return `${left} ${op} ${right}`;
}

/**
 * Checks each active rule against the item's measures. A rule "applies" when its condition is
 * true: a block rule that applies stops the quote, a warn rule shows its message, an
 * adjust_price rule changes the price by its adjustment.
 */
export function evaluateRules(rules: QuoteRule[], measures: RuleMeasures): RuleResult[] {
  return rules
    .filter((rule) => rule.active)
    .map((rule) => {
      const measure = RULE_MEASURES[rule.measure];
      const operator = RULE_OPERATORS[rule.operator];
      const limitMeasure = rule.limitMeasure ? RULE_MEASURES[rule.limitMeasure] : null;
      if (!measure || !operator || (rule.limitMeasure && !limitMeasure)) {
        return {
          ruleId: rule.id,
          code: rule.code,
          label: rule.label,
          action: 'block' as const,
          applies: true,
          adjustmentPct: null,
          message: `Rule ${rule.code} cannot be checked: its data is incomplete. Ask an admin to fix the price list.`,
          detail: describeCondition(rule),
        };
      }
      const value = measures[rule.measure];
      const limit = rule.limitMeasure ? measures[rule.limitMeasure] : rule.limit ?? NaN;
      const detail = rule.limitMeasure
        ? `${measure.describe(value)} · ${limitMeasure!.describe(limit)}`
        : measure.describe(value);
      return {
        ruleId: rule.id,
        code: rule.code,
        label: rule.label,
        action: rule.action,
        applies: operator.test(value, limit),
        adjustmentPct: rule.action === 'adjust_price' ? rule.adjustmentPct : null,
        message: rule.message,
        detail,
      };
    });
}
