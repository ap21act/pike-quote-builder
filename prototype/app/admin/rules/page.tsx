'use client';

// Admin: rules (screen 6 in docs/ui/stitch-prompts.md). Rules belong to a price list version and
// are data: what is measured, the comparison, the limit, the action, the adjustment and the message.

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  AdminOnlyNote,
  Banner,
  CheckboxField,
  Chip,
  NumberField,
  OnOffChip,
  PageLoading,
  SelectField,
  TextField,
  buttonPrimary,
  inputClass,
  td,
  th,
  useReport,
} from '@/components/admin/ui';
import {
  RULE_MEASURES,
  RULE_OPERATORS,
  describeCondition,
  formatSignedPct,
  priceListDisplayStatus,
  ruleProblem,
} from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';
import type { PriceListVersion, QuoteRule, RuleAction, RuleMeasure, RuleOperator } from '@/lib/pike-types';

const ACTIONS: Array<{ value: RuleAction; label: string }> = [
  { value: 'warn', label: 'Warn' },
  { value: 'block', label: 'Block' },
  { value: 'adjust_price', label: 'Adjust price' },
];

const MEASURE_OPTIONS = (Object.keys(RULE_MEASURES) as RuleMeasure[]).map((m) => ({ value: m, label: RULE_MEASURES[m].label }));
const OPERATOR_OPTIONS = (Object.keys(RULE_OPERATORS) as RuleOperator[]).map((o) => ({
  value: o,
  label: RULE_OPERATORS[o].symbol,
}));

const A_NUMBER = '__number';
type CompareWith = typeof A_NUMBER | RuleMeasure;
const COMPARE_OPTIONS: Array<{ value: CompareWith; label: string }> = [
  { value: A_NUMBER, label: 'a number' },
  ...MEASURE_OPTIONS,
];

function ActionChip({ action }: { action: RuleAction }) {
  if (action === 'block') return <Chip tone="error">Block</Chip>;
  if (action === 'adjust_price') return <Chip tone="warning">Adjust price</Chip>;
  return <Chip tone="warning-outline">Warn</Chip>;
}

function newRuleId(): string {
  return `rule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function adjustmentText(rule: QuoteRule): string {
  return rule.action === 'adjust_price' && rule.adjustmentPct !== null && Number.isFinite(rule.adjustmentPct)
    ? formatSignedPct(rule.adjustmentPct)
    : '—';
}

/** describeCondition, with '…' while the limit is still empty. */
function conditionPreview(rule: QuoteRule): string {
  if (rule.limitMeasure === null && (rule.limit === null || !Number.isFinite(rule.limit))) {
    const measure = RULE_MEASURES[rule.measure]?.label ?? rule.measure;
    return `${measure} ${RULE_OPERATORS[rule.operator]?.symbol ?? rule.operator} …`;
  }
  return describeCondition(rule);
}

function ReadOnlyRules({ rules }: { rules: QuoteRule[] }) {
  return (
    <table className="w-full text-left border-collapse text-sm">
      <thead>
        <tr className="bg-surface-container-low border-b border-outline-variant">
          <th className={`${th} pl-4`}>Code</th>
          <th className={`${th} whitespace-normal`}>What it checks</th>
          <th className={th}>Condition</th>
          <th className={th}>Action</th>
          <th className={th}>Adjustment</th>
          <th className={`${th} whitespace-normal`}>Message shown to the designer</th>
          <th className={`${th} pr-4 text-right`}>Active</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-outline-variant/60">
        {rules.length === 0 && (
          <tr>
            <td colSpan={7} className="py-10 text-center text-on-surface-variant">
              This price list has no rules.
            </td>
          </tr>
        )}
        {rules.map((rule) => {
          const adjustment = adjustmentText(rule);
          return (
            <tr key={rule.id} className="hover:bg-surface-container-low/60 align-top">
              <td className={`${td} pl-4 font-mono-code text-xs font-semibold text-on-surface whitespace-nowrap`}>
                {rule.code || '—'}
              </td>
              <td className={`${td} text-on-surface`}>{rule.label || '—'}</td>
              <td className={`${td} text-on-surface-variant min-w-[9rem]`}>{describeCondition(rule)}</td>
              <td className={`${td} whitespace-nowrap`}>
                <ActionChip action={rule.action} />
              </td>
              <td
                className={`${td} tabular-nums whitespace-nowrap ${
                  adjustment === '—' ? 'text-on-surface-variant' : 'font-medium text-warning'
                }`}
              >
                {adjustment}
              </td>
              <td className={`${td} text-on-surface`}>&ldquo;{rule.message}&rdquo;</td>
              <td className={`${td} pr-4 text-right whitespace-nowrap`}>
                <OnOffChip on={rule.active} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** A draft's rules: each rule is two rows, the condition and action, then what it checks and its message. */
function EditableRules({
  rules,
  onChange,
  onRemove,
}: {
  rules: QuoteRule[];
  onChange: (ruleId: string, patch: Partial<QuoteRule>) => void;
  onRemove: (rule: QuoteRule, name: string) => void;
}) {
  return (
    <table className="w-full text-left border-collapse text-sm">
      <thead>
        <tr className="bg-surface-container-low border-b border-outline-variant">
          <th className={`${th} pl-4`}>Code</th>
          <th className={th}>Condition</th>
          <th className={th}>Action</th>
          <th className={th}>Adjustment</th>
          <th className={th}>Active</th>
          <th className={`${th} pr-4`}>
            <span className="sr-only">Remove</span>
          </th>
        </tr>
      </thead>
      {rules.length === 0 && (
        <tbody>
          <tr>
            <td colSpan={6} className="py-10 text-center text-on-surface-variant">
              This draft has no rules. Use &ldquo;Add rule&rdquo; to add one.
            </td>
          </tr>
        </tbody>
      )}
      {rules.map((rule, index) => {
        const name = rule.code || `Rule ${index + 1}`;
        const problem = ruleProblem(rule);
        const compareWith: CompareWith = rule.limitMeasure ?? A_NUMBER;
        const set = (patch: Partial<QuoteRule>) => onChange(rule.id, patch);
        return (
          <tbody key={rule.id} className="border-b border-outline-variant/60 last:border-b-0">
            <tr className="align-top">
              <td className={`${td} pl-4 pt-3`}>
                <TextField
                  label={`${name} code`}
                  hideLabel
                  mono
                  widthClass="w-44"
                  placeholder="e.g. SMALL_ORDER"
                  value={rule.code}
                  onCommit={(code) => set({ code: code.toUpperCase().replace(/\s+/g, '_') })}
                />
                {problem && <p className="mt-1.5 text-xs font-medium text-error">Problem: {problem}</p>}
              </td>
              <td className={`${td} pt-3`}>
                <div className="flex flex-col gap-1.5 w-[19rem]">
                  <SelectField
                    label={`${name} measure`}
                    hideLabel
                    widthClass="w-full"
                    value={rule.measure}
                    options={MEASURE_OPTIONS}
                    onChange={(measure) => set({ measure })}
                  />
                  <div className="flex items-center gap-1.5">
                    <SelectField
                      label={`${name} comparison`}
                      hideLabel
                      value={rule.operator}
                      options={OPERATOR_OPTIONS}
                      onChange={(operator) => set({ operator })}
                    />
                    <SelectField
                      label={`${name} compare with`}
                      hideLabel
                      widthClass="min-w-0 flex-1"
                      value={compareWith}
                      options={COMPARE_OPTIONS}
                      onChange={(value) =>
                        set(value === A_NUMBER ? { limitMeasure: null } : { limitMeasure: value, limit: null })
                      }
                    />
                    {compareWith === A_NUMBER && (
                      <NumberField
                        label={`${name} limit`}
                        hideLabel
                        widthClass="w-16"
                        value={rule.limit}
                        onCommit={(limit) => set({ limit })}
                      />
                    )}
                  </div>
                  <span className="text-xs text-on-surface-variant">{conditionPreview(rule)}</span>
                </div>
              </td>
              <td className={`${td} pt-3`}>
                <SelectField
                  label={`${name} action`}
                  hideLabel
                  value={rule.action}
                  options={ACTIONS}
                  onChange={(action) => set(action === 'adjust_price' ? { action } : { action, adjustmentPct: null })}
                />
              </td>
              <td className={`${td} pt-3`}>
                {rule.action === 'adjust_price' ? (
                  <NumberField
                    label={`${name} adjustment`}
                    hideLabel
                    widthClass="w-16"
                    suffix="%"
                    value={rule.adjustmentPct}
                    onCommit={(adjustmentPct) => set({ adjustmentPct })}
                  />
                ) : (
                  <span className="text-on-surface-variant">—</span>
                )}
              </td>
              <td className={`${td} pt-3`}>
                <CheckboxField label={`${name} active`} hideLabel checked={rule.active} onChange={(active) => set({ active })} />
              </td>
              <td className={`${td} pr-4 pt-3 text-right`}>
                <button
                  type="button"
                  onClick={() => onRemove(rule, name)}
                  aria-label={`Remove ${name}`}
                  className="p-1 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </td>
            </tr>
            <tr>
              <td colSpan={6} className="px-4 pb-4 pt-1">
                <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3">
                  <div>
                    <TextField
                      srPrefix={name}
                      label="What it checks"
                      value={rule.label}
                      placeholder="e.g. Books in the item"
                      onCommit={(label) => set({ label })}
                    />
                  </div>
                  <div>
                    <TextField
                      srPrefix={name}
                      label="Message shown to the designer"
                      value={rule.message}
                      onCommit={(message) => set({ message })}
                    />
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        );
      })}
    </table>
  );
}

export default function RulesPage() {
  const { state, hydrated, isAdmin, updateDraftPriceList } = usePikeStore();
  const report = useReport();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const today = state.settings.todayIso;

  const lists = useMemo(
    () => [...state.priceLists].sort((a, b) => b.validFrom.localeCompare(a.validFrom)),
    [state.priceLists],
  );
  const live = lists.find((l) => priceListDisplayStatus(l, state.priceLists, today) === 'Live');
  const selected = lists.find((l) => l.id === selectedId) ?? live ?? lists[0];

  const shell = (children: React.ReactNode) => (
    <AppShell
      headerLeft={<h1 className="text-xl font-bold font-headline text-primary tracking-tight">Rules</h1>}
      footerText="Rules are checked per quote item. A blocking rule stops the quote being sent."
      maxWidthClass="max-w-[1440px]"
    >
      {children}
    </AppShell>
  );

  if (!hydrated) return shell(<PageLoading />);
  if (!selected) return shell(<p className="text-sm text-on-surface-variant">There are no price lists in data/price-lists.json.</p>);

  const editable = isAdmin && selected.status === 'draft';
  const optionLabel = (list: PriceListVersion) => {
    const status = priceListDisplayStatus(list, state.priceLists, today);
    return `${list.name} (${status}${list.status === 'draft' ? '' : ', read-only'})`;
  };

  const edit = (updater: (prev: PriceListVersion) => PriceListVersion) =>
    report(updateDraftPriceList(selected.id, updater));
  const setRule = (ruleId: string, patch: Partial<QuoteRule>) =>
    edit((l) => ({ ...l, rules: l.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)) }));

  const addRule = () =>
    edit((l) => ({
      ...l,
      rules: [
        ...l.rules,
        {
          id: newRuleId(),
          code: '',
          label: '',
          measure: MEASURE_OPTIONS[0].value,
          operator: OPERATOR_OPTIONS[0].value,
          limit: null,
          limitMeasure: null,
          action: 'warn',
          adjustmentPct: null,
          message: '',
          active: true,
        },
      ],
    }));

  const example =
    selected.rules.find((r) => r.active && r.action === 'adjust_price' && r.message) ??
    selected.rules.find((r) => r.active && r.action === 'warn' && r.message);

  return shell(
    <>
      <div className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <label htmlFor="rules-version" className="block text-xs font-medium text-on-surface-variant mb-1.5">
              Price list version
            </label>
            <select
              id="rules-version"
              value={selected.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className={`${inputClass} py-2 font-medium`}
            >
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {optionLabel(list)}
                </option>
              ))}
            </select>
          </div>
          {editable && (
            <button type="button" onClick={addRule} className={buttonPrimary}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add rule
            </button>
          )}
        </div>
        <p className="text-sm text-on-surface-variant leading-relaxed max-w-3xl">
          Rules belong to a price list version. Every rule is checked per quote item. When several price adjustments
          apply they multiply together (open question for Pike).
        </p>
        {!isAdmin && <AdminOnlyNote what="rules" />}
      </div>

      {editable ? (
        <Banner>
          You are editing the draft &ldquo;{selected.name}&rdquo;. Changes save when you leave a field. A rule with a
          problem stops the draft going live.
        </Banner>
      ) : (
        selected.status !== 'draft' && (
          <Banner>
            The rules of an approved price list are read-only. To change one, copy the list to a new draft on the Price
            lists page.
          </Banner>
        )
      )}

      <section className="relative bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
        <div className="relative overflow-x-auto">
          {editable ? (
            <EditableRules
              rules={selected.rules}
              onChange={setRule}
              onRemove={(rule, name) => {
                if (!window.confirm(`Remove ${name} from "${selected.name}"?`)) return;
                edit((l) => ({ ...l, rules: l.rules.filter((r) => r.id !== rule.id) }));
              }}
            />
          ) : (
            <ReadOnlyRules rules={selected.rules} />
          )}
        </div>
      </section>

      <section aria-label="What the actions do" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 ${example ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-2.5">
            <div>
              <Chip tone="warning-outline">Warn</Chip>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">Shows a message; the quote can still be sent.</p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-2.5">
            <div>
              <Chip tone="error">Block</Chip>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">Stops the quote until it is fixed.</p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-2.5">
            <div>
              <Chip tone="warning">Adjust price</Chip>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Changes the price by the adjustment percentage.
            </p>
          </div>
        </div>
        {example && (
          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold font-headline text-on-surface">How the designer sees it</h2>
              <span className="text-xs text-on-surface-variant">When {describeCondition(example).toLowerCase()}</span>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-warning-container border border-warning/25 text-warning">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm font-medium leading-snug">{example.message}</p>
            </div>
          </div>
        )}
      </section>
    </>,
  );
}
