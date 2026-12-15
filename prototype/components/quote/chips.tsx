import React from 'react';
import { formatSignedPct } from '@/lib/engine';
import type { QuoteStatus } from '@/lib/pike-types';

export const STATUS_LABELS: Record<QuoteStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  declined: 'Declined',
  expired: 'Expired',
  superseded: 'Superseded',
};

const STATUS_CLASSES: Record<QuoteStatus, string> = {
  draft: 'bg-surface-container-high text-on-surface-variant border-outline-variant/60',
  sent: 'bg-secondary-container text-primary border-transparent',
  accepted: 'bg-success-container text-success border-transparent',
  declined: 'bg-error-container text-on-error-container border-transparent',
  expired: 'bg-warning-container text-warning border-transparent',
  superseded: 'bg-surface-container text-on-surface-variant border-outline-variant/60',
};

export function StatusChip({ status, children }: { status: QuoteStatus; children?: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${STATUS_CLASSES[status]}`}
    >
      {children ?? STATUS_LABELS[status]}
    </span>
  );
}

export function LeadTimeChip({ band, pct }: { band: string | null; pct: number }) {
  if (!band) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold bg-error-container text-on-error-container">
        Too soon
      </span>
    );
  }
  const tone =
    pct >= 20
      ? 'bg-error-container text-on-error-container'
      : pct > 0
        ? 'bg-warning-container text-warning'
        : 'bg-surface-container text-on-surface-variant';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold whitespace-nowrap ${tone}`}>
      {band}
      {pct !== 0 ? ` ${formatSignedPct(pct)}` : ''}
    </span>
  );
}
