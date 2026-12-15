'use client';

// Small building blocks shared by the admin pages: fields that save when you leave them,
// chips, cards and notes. No data or prices here.

import React, { useId, useRef, useState } from 'react';
import { AlertTriangle, Info, Lock } from 'lucide-react';
import type { PriceListDisplayStatus } from '@/lib/engine';
import { type ActionResult, usePikeStore } from '@/lib/pike-store';

export const inputClass =
  'px-2 py-1 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container disabled:opacity-60';

export const buttonPrimary =
  'inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-on-primary bg-primary-container hover:bg-primary transition-colors duration-150 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed';

export const buttonSecondary =
  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-on-surface bg-surface-container-lowest border border-outline-variant hover:bg-surface-container transition-colors duration-150 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed';

export const buttonDanger =
  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-error bg-surface-container-lowest border border-error/40 hover:bg-error-container transition-colors duration-150 whitespace-nowrap';

/**
 * Shows an admin action's result as a toast. A plain field save ("Saved.") is shown by the field
 * itself, so only refusals and actions with something to say get a toast.
 */
export function useReport(): (result: ActionResult) => void {
  const { pushToast } = usePikeStore();
  return (result) => {
    if (result.ok && result.message === 'Saved.') return;
    pushToast(result.message, result.ok ? 'success' : 'error');
  };
}

function FieldLabel({
  id,
  label,
  hideLabel,
  srPrefix,
}: {
  id: string;
  label: string;
  hideLabel?: boolean;
  /** Read by screen readers only, before the label: tells apart fields that share a visible label. */
  srPrefix?: string;
}) {
  return (
    <label htmlFor={id} className={hideLabel ? 'sr-only' : 'block text-xs font-medium text-on-surface-variant mb-1.5'}>
      {srPrefix && <span className="sr-only">{srPrefix} </span>}
      {label}
    </label>
  );
}

function numberText(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
}

interface NumberFieldProps {
  label: string;
  hideLabel?: boolean;
  value: number | null | undefined;
  /** Called when the person leaves the field with a changed, valid number (or null if allowEmpty). */
  onCommit: (value: number | null) => void;
  /** Leaving it empty saves null. Otherwise an empty field goes back to its saved value. */
  allowEmpty?: boolean;
  readOnly?: boolean;
  /** How the value reads when read-only. */
  display?: (value: number) => React.ReactNode;
  prefix?: string;
  suffix?: string;
  widthClass?: string;
  placeholder?: string;
}

export function NumberField({
  label,
  hideLabel,
  value,
  onCommit,
  allowEmpty,
  readOnly,
  display,
  prefix,
  suffix,
  widthClass = 'w-20',
  placeholder,
}: NumberFieldProps) {
  const id = useId();
  const { pushToast } = usePikeStore();
  const [text, setText] = useState<string | null>(null);
  const cancelled = useRef(false);

  if (readOnly) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return <span className="text-on-surface-variant">—</span>;
    }
    return <span className="tabular-nums">{display ? display(value) : numberText(value)}</span>;
  }

  const commit = () => {
    const raw = text;
    setText(null);
    if (raw === null) return;
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const trimmed = raw.trim();
    if (trimmed === '') {
      if (allowEmpty && value !== null) onCommit(null);
      return;
    }
    const parsed = Number(trimmed.replace(/,/g, ''));
    if (!Number.isFinite(parsed)) {
      pushToast(`${label}: enter a number, for example 12.5.`, 'error');
      return;
    }
    if (parsed !== value) onCommit(parsed);
  };

  return (
    <>
      <FieldLabel id={id} label={label} hideLabel={hideLabel} />
      <span className="inline-flex items-center gap-1">
        {prefix && <span className="text-on-surface-variant text-sm">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          value={text ?? numberText(value)}
          onFocus={() => setText(numberText(value))}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') {
              cancelled.current = true;
              e.currentTarget.blur();
            }
          }}
          className={`${inputClass} ${widthClass} text-right tabular-nums`}
        />
        {suffix && <span className="text-on-surface-variant text-xs whitespace-nowrap">{suffix}</span>}
      </span>
    </>
  );
}

interface TextFieldProps {
  label: string;
  hideLabel?: boolean;
  srPrefix?: string;
  value: string;
  onCommit: (value: string) => void;
  readOnly?: boolean;
  multiline?: boolean;
  mono?: boolean;
  required?: boolean;
  widthClass?: string;
  placeholder?: string;
}

export function TextField({
  label,
  hideLabel,
  srPrefix,
  value,
  onCommit,
  readOnly,
  multiline,
  mono,
  required,
  widthClass = 'w-full',
  placeholder,
}: TextFieldProps) {
  const id = useId();
  const { pushToast } = usePikeStore();
  const [text, setText] = useState<string | null>(null);
  const cancelled = useRef(false);

  if (readOnly) {
    return value ? (
      <span className={mono ? 'font-mono-code text-xs font-semibold' : ''}>{value}</span>
    ) : (
      <span className="text-on-surface-variant">—</span>
    );
  }

  const commit = () => {
    const raw = text;
    setText(null);
    if (raw === null) return;
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const trimmed = raw.trim();
    if (trimmed === value) return;
    if (required && trimmed === '') {
      pushToast(`${label} cannot be empty.`, 'error');
      return;
    }
    onCommit(trimmed);
  };

  const shared = {
    id,
    value: text ?? value,
    placeholder,
    onFocus: () => setText(value),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText(e.target.value),
    onBlur: commit,
    className: `${inputClass} ${widthClass} ${mono ? 'font-mono-code text-xs' : ''}`,
  };

  return (
    <>
      <FieldLabel id={id} label={label} hideLabel={hideLabel} srPrefix={srPrefix} />
      {multiline ? (
        <textarea
          {...shared}
          rows={2}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              cancelled.current = true;
              e.currentTarget.blur();
            }
          }}
        />
      ) : (
        <input
          {...shared}
          type="text"
          autoComplete="off"
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            if (e.key === 'Escape') {
              cancelled.current = true;
              e.currentTarget.blur();
            }
          }}
        />
      )}
    </>
  );
}

export function CheckboxField({
  label,
  hideLabel,
  checked,
  onChange,
  readOnly,
}: {
  label: string;
  hideLabel?: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
  readOnly?: boolean;
}) {
  const id = useId();
  if (readOnly) return <OnOffChip on={checked} />;
  return (
    <span className="inline-flex items-center gap-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-primary-container"
      />
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm text-on-surface'}>
        {label}
      </label>
    </span>
  );
}

export function SelectField<T extends string>({
  label,
  hideLabel,
  value,
  options,
  onChange,
  widthClass = '',
}: {
  label: string;
  hideLabel?: boolean;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  widthClass?: string;
}) {
  const id = useId();
  return (
    <>
      <FieldLabel id={id} label={label} hideLabel={hideLabel} />
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={`${inputClass} ${widthClass}`}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </>
  );
}

// ------------------------------------------------------------------ Chips, cards, notes

const chipBase = 'inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs shrink-0';

const STATUS_CHIP: Record<PriceListDisplayStatus, string> = {
  Draft: 'font-medium bg-surface-container text-on-surface-variant border border-outline-variant',
  Live: 'font-semibold bg-secondary-container text-primary',
  Scheduled: 'font-semibold bg-primary-fixed text-on-primary-fixed',
  Retired: 'font-medium bg-surface-container-high text-on-surface-variant',
};

export function StatusChip({ status }: { status: PriceListDisplayStatus }) {
  return <span className={`${chipBase} ${STATUS_CHIP[status]}`}>{status}</span>;
}

export function OnOffChip({ on }: { on: boolean }) {
  return on ? (
    <span className={`${chipBase} font-medium bg-secondary-container text-primary`}>On</span>
  ) : (
    <span className={`${chipBase} font-medium bg-surface-container-high text-on-surface-variant`}>Off</span>
  );
}

export function Chip({ tone, children }: { tone: 'neutral' | 'warning' | 'error' | 'warning-outline'; children: React.ReactNode }) {
  const classes = {
    neutral: 'font-medium bg-surface-container text-on-surface-variant',
    warning: 'font-semibold bg-warning-container text-warning',
    'warning-outline': 'font-semibold border border-warning/60 text-warning bg-surface-container-lowest',
    error: 'font-semibold bg-error-container text-on-error-container',
  }[tone];
  return <span className={`${chipBase} ${classes}`}>{children}</span>;
}

export function Card({
  title,
  description,
  actions,
  flush,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** No padding around the children (for full-width tables). */
  flush?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="relative bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
      <div className={`flex flex-wrap items-start justify-between gap-3 px-6 pt-5 ${flush ? 'pb-4' : 'pb-3'}`}>
        <div>
          <h2 className="text-base font-bold font-headline text-on-surface">{title}</h2>
          {description && <p className="text-xs text-on-surface-variant mt-0.5">{description}</p>}
        </div>
        {actions}
      </div>
      <div className={flush ? '' : 'px-6 pb-6'}>{children}</div>
    </section>
  );
}

export function Banner({ tone = 'info', children }: { tone?: 'info' | 'warning' | 'error'; children: React.ReactNode }) {
  if (tone === 'warning') {
    return (
      <div role="note" className="flex items-start gap-3 px-4 py-3 rounded-xl bg-warning-container border border-warning/25 text-sm text-warning">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="leading-relaxed">{children}</div>
      </div>
    );
  }
  if (tone === 'error') {
    return (
      <div role="note" className="flex items-start gap-3 px-4 py-3 rounded-xl bg-error-container border border-error/25 text-sm text-on-error-container">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="leading-relaxed">{children}</div>
      </div>
    );
  }
  return (
    <div role="note" className="flex items-start gap-3 p-4 rounded-xl bg-secondary-container/60 border border-outline-variant text-sm text-on-surface">
      <Info className="w-4 h-4 shrink-0 mt-0.5 text-primary" aria-hidden="true" />
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}

export function AdminOnlyNote({ what }: { what: string }) {
  return (
    <p className="flex items-center gap-2 text-xs text-on-surface-variant">
      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      Only admins can change {what}. Switch user at the bottom of the menu.
    </p>
  );
}

export function PageLoading() {
  return <p className="text-sm text-on-surface-variant">Loading…</p>;
}

/** Table header cell and body cell classes shared by the admin tables. */
export const th = 'py-2.5 px-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap';
export const td = 'py-2.5 px-3 align-middle';
