'use client';

import React, { useId, useState } from 'react';

interface NumberFieldProps {
  label: string;
  value: number | undefined;
  onChange: (value: number) => void;
  suffix?: string;
  min?: number;
  step?: number;
  disabled?: boolean;
  hint?: React.ReactNode;
  className?: string;
  /** Hide the label visually (it is still read by screen readers). */
  hideLabel?: boolean;
}

/** A number input that lets you clear it while typing; it reports only valid numbers. */
export function NumberField({ label, value, onChange, suffix, min = 0, step = 1, disabled, hint, className, hideLabel }: NumberFieldProps) {
  const id = useId();
  // While the field has focus it shows what was typed (even an empty box); otherwise the value.
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === undefined ? '' : String(value));

  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'block text-xs font-medium text-on-surface-variant mb-1.5'}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          disabled={disabled}
          value={shown}
          onFocus={() => setDraft(shown)}
          onBlur={() => setDraft(null)}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value !== '' && Number.isFinite(n) && n >= min) onChange(n);
          }}
          className={`w-full px-3 py-2 ${suffix ? 'pr-12' : ''} rounded-lg bg-surface-container-lowest border border-outline-variant text-sm text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container disabled:bg-surface-container-low disabled:text-on-surface-variant`}
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-on-surface-variant pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
      {hint && <p className="text-xs text-on-surface-variant mt-1">{hint}</p>}
    </div>
  );
}
