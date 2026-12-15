'use client';

// The live price panel (UI sketch screen 2, right column). Every figure comes from the engine.
// On a draft, a line can be changed by hand: the change is marked and logged with who and when.

import React, { useState } from 'react';
import { History, Pencil, RotateCcw, X } from 'lucide-react';
import { formatDate, formatMoney, formatSignedPct } from '@/lib/engine';
import type { OverrideKey, OverrideLogEntry, PriceLine, QuotePriceSnapshot } from '@/lib/pike-types';

interface PricePanelProps {
  price: QuotePriceSnapshot;
  editable: boolean;
  listMarkupPct: number | null;
  overrideLog: OverrideLogEntry[];
  onOverride: (key: OverrideKey, value: number | null) => void;
  onClearOverrides: () => void;
  lockedNote?: string;
}

function EditBox({
  label,
  initial,
  suffix,
  onSave,
  onCancel,
}: {
  label: string;
  initial: number;
  suffix: string;
  onSave: (value: number) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(String(initial));
  const save = () => {
    const n = Number(text);
    if (text.trim() !== '' && Number.isFinite(n)) onSave(n);
    else onCancel();
  };
  return (
    <span className="inline-flex items-center gap-1">
      {suffix === '£' && <span className="text-xs text-on-surface-variant">£</span>}
      <input
        autoFocus
        type="number"
        step="0.01"
        aria-label={`New value for ${label}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
          if (e.key === 'Escape') onCancel();
        }}
        onBlur={save}
        className="w-24 px-2 py-0.5 rounded border border-primary-container text-right text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container/30"
      />
      {suffix === '%' && <span className="text-xs text-on-surface-variant">%</span>}
    </span>
  );
}

function Row({
  line,
  label,
  amount,
  editable,
  editing,
  setEditing,
  onOverride,
  emphasis,
  note,
}: {
  line?: PriceLine;
  label: React.ReactNode;
  amount: number;
  editable: boolean;
  editing: OverrideKey | null;
  setEditing: (key: OverrideKey | null) => void;
  onOverride: (key: OverrideKey, value: number | null) => void;
  emphasis?: boolean;
  note?: string;
}) {
  const key = line?.key;
  const isEditing = key !== undefined && editing === key;
  const plainLabel = line?.label ?? (typeof label === 'string' ? label : '');
  return (
    <div
      className={`flex items-start justify-between gap-3 py-1.5 ${emphasis ? 'font-semibold text-on-surface' : 'text-on-surface'}`}
      data-testid={key ? `line-${key}` : undefined}
      data-overridden={line?.overridden ? 'true' : undefined}
    >
      <div className="min-w-0">
        <div>{label}</div>
        {note && <div className="text-xs text-on-surface-variant">{note}</div>}
        {line?.overridden && (
          <div className="text-xs text-warning">
            Changed by hand · engine says {formatMoney(line.computed)}
          </div>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {isEditing && key ? (
          <EditBox
            label={plainLabel}
            initial={amount}
            suffix="£"
            onSave={(v) => {
              setEditing(null);
              onOverride(key, v);
            }}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <span className={`tabular-nums ${line?.overridden ? 'text-warning font-semibold' : ''}`} data-testid={key ? `value-${key}` : undefined}>
            {formatMoney(amount)}
          </span>
        )}
        {editable && key && !isEditing && (
          <button
            type="button"
            onClick={() => setEditing(key)}
            aria-label={`Change ${plainLabel} by hand`}
            className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
        {editable && line?.overridden && !isEditing && (
          <button
            type="button"
            onClick={() => onOverride(line.key, null)}
            aria-label={`Put ${plainLabel} back to the engine figure`}
            className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-surface-container"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

function logValue(entry: OverrideLogEntry, value: number | null): string {
  if (value === null) return 'the engine figure';
  return entry.key === 'markupPct' ? `${value}%` : formatMoney(value);
}

export function PricePanel({ price, editable, listMarkupPct, overrideLog, onOverride, onClearOverrides, lockedNote }: PricePanelProps) {
  const [editing, setEditing] = useState<OverrideKey | null>(null);
  const [showLog, setShowLog] = useState(false);
  const line = (key: OverrideKey) => price.lines.find((l) => l.key === key);
  const rowProps = { editable, editing, setEditing, onOverride };
  const markupOverridden = price.overriddenKeys.includes('markupPct');
  const productionKeys: OverrideKey[] = ['setup', 'labour', 'machine', 'materials', 'assembly', 'format', 'tooling', 'fabric'];

  if (price.lines.length === 0) {
    return (
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5">
        <h2 className="text-sm font-bold font-headline text-on-surface mb-2">Price</h2>
        <p className="text-sm text-error" data-testid="price-error">
          {price.blockers[0] ?? 'This quote cannot be priced yet.'}
        </p>
      </section>
    );
  }

  return (
    <section
      className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5 text-sm"
      aria-labelledby="price-title"
    >
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <h2 id="price-title" className="text-sm font-bold font-headline text-on-surface">
          {editable ? 'Price (live)' : 'Price (as sent)'}
        </h2>
        {editable && price.overriddenKeys.length > 0 && (
          <button
            type="button"
            onClick={onClearOverrides}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            Undo all changes
          </button>
        )}
      </div>
      {lockedNote && <p className="text-xs text-on-surface-variant mb-2">{lockedNote}</p>}

      <div className="divide-y divide-outline-variant/40">
        <div className="pb-1">
          {productionKeys.map((key) => {
            const l = line(key)!;
            const note =
              key === 'fabric' && price.pikeSwatchCount === 0
                ? 'Customer supplies'
                : key === 'format' && l.computed === 0
                  ? 'Standard size'
                  : key === 'tooling' && l.computed === 0
                    ? 'No cutting die'
                    : undefined;
            return <Row key={key} line={l} label={l.label} amount={l.value} note={note} {...rowProps} />;
          })}
        </div>
        <Row label="Production cost" amount={price.productionCost} emphasis {...rowProps} />
        <Row
          line={line('lead')}
          label={
            price.leadTimeBand
              ? `Lead time: ${price.leadTimeBand} ${formatSignedPct(price.leadTimeSurchargePct)}`
              : 'Lead time: no band'
          }
          amount={price.leadTimeCost}
          {...rowProps}
        />
        <Row
          line={line('rules')}
          label={
            price.ruleAdjustmentPcts.length
              ? `Rule adjustments ${price.ruleAdjustmentPcts.map(formatSignedPct).join(' × ')}`
              : 'Rule adjustments'
          }
          amount={price.ruleAdjustments}
          {...rowProps}
        />
        <div className="flex items-start justify-between gap-3 py-1.5" data-testid="line-markup" data-overridden={markupOverridden ? 'true' : undefined}>
          <div>
            <div>Markup {price.markupPct}%</div>
            {markupOverridden && listMarkupPct !== null && (
              <div className="text-xs text-warning">Changed by hand · price list says {listMarkupPct}%</div>
            )}
          </div>
          <div className="flex items-center gap-1">
            {editing === 'markupPct' ? (
              <EditBox
                label="Markup %"
                initial={price.markupPct}
                suffix="%"
                onSave={(v) => {
                  setEditing(null);
                  onOverride('markupPct', v);
                }}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <span className={`tabular-nums ${markupOverridden ? 'text-warning font-semibold' : ''}`} data-testid="value-markup">
                {formatMoney(price.markupAmount)}
              </span>
            )}
            {editable && editing !== 'markupPct' && (
              <button
                type="button"
                onClick={() => setEditing('markupPct')}
                aria-label="Change markup % by hand"
                className="p-1 rounded text-on-surface-variant hover:text-primary hover:bg-surface-container"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {editable && markupOverridden && editing !== 'markupPct' && (
              <button
                type="button"
                onClick={() => onOverride('markupPct', null)}
                aria-label="Put markup % back to the price list figure"
                className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-surface-container"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        <Row label="Price before shipping" amount={price.priceBeforeShipping} emphasis {...rowProps} />
        <Row
          line={line('shipping')}
          label={`Shipping and handling (${price.activeAddressCount} ${price.activeAddressCount === 1 ? 'address' : 'addresses'})`}
          amount={price.shippingCost}
          {...rowProps}
        />
      </div>

      <div className="mt-3 pt-3 border-t-2 border-primary-container/40">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-headline font-bold text-on-surface">Total</span>
          <span className="text-2xl font-bold font-headline text-primary tabular-nums" data-testid="total">
            {formatMoney(price.totalExclVat)}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2 text-xs text-on-surface-variant">
          <span>excl. VAT</span>
          <span className="tabular-nums" data-testid="per-book">
            {formatMoney(price.perBook)} per book
          </span>
        </div>
      </div>

      {overrideLog.length > 0 && (
        <div className="mt-4 pt-3 border-t border-outline-variant/60">
          <button
            type="button"
            onClick={() => setShowLog((v) => !v)}
            aria-expanded={showLog}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <History className="w-3.5 h-3.5" />
            {showLog ? 'Hide' : 'Show'} changes made by hand ({overrideLog.length})
          </button>
          {showLog && (
            <ol className="mt-2 space-y-1.5 text-xs text-on-surface-variant" data-testid="override-log">
              {[...overrideLog].reverse().map((entry, i) => (
                <li key={`${entry.at}-${i}`}>
                  <span className="text-on-surface font-medium">{entry.by}</span>, {formatDate(entry.at.slice(0, 10))}{' '}
                  {entry.at.slice(11, 16)}: {entry.label} {logValue(entry, entry.from)} → {logValue(entry, entry.to)}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
