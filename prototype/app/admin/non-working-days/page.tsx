'use client';

// Admin: non-working days. Weekdays the factory is closed. Weekends are always skipped.

import React, { useState } from 'react';
import { CalendarPlus, Download, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  AdminOnlyNote,
  Card,
  Chip,
  PageLoading,
  buttonPrimary,
  buttonSecondary,
  inputClass,
  td,
  th,
  useReport,
} from '@/components/admin/ui';
import { formatDate, isIsoDate, isWeekend, weekdayName } from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';
import type { NonWorkingDay } from '@/lib/pike-types';

type Reason = NonWorkingDay['reason'];

const REASONS: Array<{ value: Reason; label: string }> = [
  { value: 'bank_holiday', label: 'Bank holiday' },
  { value: 'shutdown', label: 'Shutdown' },
];

export default function NonWorkingDaysPage() {
  const { state, hydrated, isAdmin, pushToast, addNonWorkingDay, removeNonWorkingDay, addGovUkBankHolidays } =
    usePikeStore();
  const report = useReport();
  const [day, setDay] = useState('');
  const [reason, setReason] = useState<Reason>('shutdown');
  const [description, setDescription] = useState('');

  const shell = (children: React.ReactNode) => (
    <AppShell
      headerLeft={<h1 className="text-xl font-bold font-headline text-primary tracking-tight">Non-working days</h1>}
      footerText="Working days are counted from the day a quote is priced to the date required, skipping weekends and these days."
    >
      {children}
    </AppShell>
  );

  if (!hydrated) return shell(<PageLoading />);

  const today = state.settings.todayIso;
  const days = [...state.catalogue.nonWorkingDays].sort((a, b) => a.day.localeCompare(b.day));
  const weekendChosen = isIsoDate(day) && isWeekend(day);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isIsoDate(day)) {
      pushToast('Choose a date.', 'error');
      return;
    }
    if (isWeekend(day)) {
      pushToast(`${formatDate(day)} is a ${weekdayName(day)}: weekends are already skipped.`, 'error');
      return;
    }
    const result = addNonWorkingDay({ day, reason, description: description.trim() });
    report(result);
    if (result.ok) {
      setDay('');
      setDescription('');
    }
  };

  return shell(
    <>
      <div className="space-y-2">
        <p className="text-sm text-on-surface-variant max-w-3xl">
          Weekends are always skipped. List every other day the factory is closed: working days set the lead-time band,
          so a missing closure under-prices rush jobs.
        </p>
        {!isAdmin && <AdminOnlyNote what="non-working days" />}
      </div>

      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3">
          <Card title="Add a day" description="Draft quotes are priced with it straight away. Sent quotes keep their prices.">
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-[auto_auto_1fr] gap-3 items-end">
                <div>
                  <label htmlFor="nwd-date" className="block text-xs font-medium text-on-surface-variant mb-1.5">
                    Date
                  </label>
                  <input
                    id="nwd-date"
                    type="date"
                    required
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    className={`${inputClass} py-2 tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="nwd-reason" className="block text-xs font-medium text-on-surface-variant mb-1.5">
                    Reason
                  </label>
                  <select
                    id="nwd-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value as Reason)}
                    className={`${inputClass} py-2`}
                  >
                    {REASONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="nwd-description" className="block text-xs font-medium text-on-surface-variant mb-1.5">
                    Description
                  </label>
                  <input
                    id="nwd-description"
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Summer maintenance shutdown"
                    className={`${inputClass} py-2 w-full`}
                  />
                </div>
              </div>
              {weekendChosen && (
                <p className="text-xs font-medium text-error">
                  {formatDate(day)} is a {weekdayName(day)}: weekends are already skipped.
                </p>
              )}
              <button type="submit" className={buttonPrimary}>
                <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                Add day
              </button>
            </form>
          </Card>
          </div>

          <div className="lg:col-span-2">
            <Card title="Bank holidays">
              <p className="text-sm text-on-surface-variant mb-3">
                The list is a copy of{' '}
                <a
                  href="https://www.gov.uk/bank-holidays.json"
                  className="text-primary underline underline-offset-2"
                  target="_blank"
                  rel="noreferrer"
                >
                  https://www.gov.uk/bank-holidays.json
                </a>{' '}
                (England and Wales) saved in <span className="font-mono-code text-xs">data/bank-holidays-england-and-wales.json</span>.
                Days already listed or in the past are left out.
              </p>
              <button type="button" onClick={() => report(addGovUkBankHolidays())} className={buttonSecondary}>
                <Download className="w-4 h-4" aria-hidden="true" />
                Add bank holidays from the GOV.UK list
              </button>
            </Card>
          </div>
        </div>
      )}

      <Card title="Non-working days" description={`${days.length} ${days.length === 1 ? 'day' : 'days'}, in date order.`} flush>
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm border-collapse text-left">
            <thead>
              <tr className="bg-surface-container-low/60 border-y border-outline-variant">
                <th className={`${th} pl-6`}>Date</th>
                <th className={th}>Reason</th>
                <th className={`${th} ${isAdmin ? '' : 'pr-6'}`}>Description</th>
                {isAdmin && (
                  <th className={`${th} pr-6`}>
                    <span className="sr-only">Remove</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {days.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 4 : 3} className="py-10 text-center text-on-surface-variant">
                    No non-working days yet.
                  </td>
                </tr>
              )}
              {days.map((d) => {
                const past = d.day < today;
                return (
                  <tr key={d.id} className={past ? 'text-on-surface-variant' : 'text-on-surface'}>
                    <td className={`${td} pl-6 whitespace-nowrap`}>
                      <span className="font-medium tabular-nums">{formatDate(d.day)}</span>
                      <span className="block text-xs text-on-surface-variant">
                        {weekdayName(d.day)}
                        {past && ' · past'}
                      </span>
                    </td>
                    <td className={td}>
                      {d.reason === 'shutdown' ? <Chip tone="warning">Shutdown</Chip> : <Chip tone="neutral">Bank holiday</Chip>}
                    </td>
                    <td className={`${td} ${isAdmin ? '' : 'pr-6'}`}>{d.description || '—'}</td>
                    {isAdmin && (
                      <td className={`${td} pr-6 text-right`}>
                        <button
                          type="button"
                          onClick={() => report(removeNonWorkingDay(d.id))}
                          aria-label={`Remove ${formatDate(d.day)}, ${d.description}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-error hover:bg-error-container"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>,
  );
}
