import React from 'react';
import { AlertTriangle, BadgePercent, Check, OctagonX } from 'lucide-react';
import type { QuotePriceSnapshot } from '@/lib/pike-types';

/** The rule results from the engine, plus anything else that stops the quote being sent. */
export function RuleChecks({ price }: { price: QuotePriceSnapshot }) {
  const ruleMessages = new Set(price.ruleResults.filter((r) => r.applies).map((r) => r.message));
  const otherBlockers = price.blockers.filter((b) => !ruleMessages.has(b));
  const otherWarnings = price.warnings.filter((w) => !ruleMessages.has(w));

  return (
    <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-5" aria-labelledby="rule-checks-title">
      <h2 id="rule-checks-title" className="text-sm font-bold font-headline text-on-surface mb-3">
        Rule checks
      </h2>
      <ul className="space-y-2.5 text-sm" data-testid="rule-checks">
        {otherBlockers.map((text) => (
          <li key={text} className="flex gap-2.5 text-error" data-testid="blocker">
            <OctagonX className="w-4 h-4 mt-0.5 shrink-0" aria-label="Blocks the quote" />
            <span>{text}</span>
          </li>
        ))}
        {price.ruleResults.map((result) => {
          const tone = !result.applies
            ? 'text-on-surface'
            : result.action === 'block'
              ? 'text-error'
              : 'text-warning';
          const Icon = !result.applies ? Check : result.action === 'block' ? OctagonX : result.action === 'warn' ? AlertTriangle : BadgePercent;
          const iconLabel = !result.applies
            ? 'Passed'
            : result.action === 'block'
              ? 'Blocks the quote'
              : result.action === 'warn'
                ? 'Warning'
                : 'Price adjusted';
          return (
            <li key={result.ruleId} className={`flex gap-2.5 ${tone}`} data-testid={`rule-${result.code}`} data-applies={result.applies}>
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${!result.applies ? 'text-success' : ''}`} aria-label={iconLabel} />
              <span>
                {result.applies ? result.message : `${result.label}: ${result.detail}`}{' '}
                <span className="font-mono-code text-[11px] text-on-surface-variant">({result.code})</span>
              </span>
            </li>
          );
        })}
        {otherWarnings.map((text) => (
          <li key={text} className="flex gap-2.5 text-warning">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-label="Warning" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
