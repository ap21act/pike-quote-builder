'use client';

// Admin: price lists (screen 5 in docs/ui/stitch-prompts.md). What everything costs, by version.
// Live, scheduled and retired lists are read-only; a draft is edited here and goes live when it is
// complete and another admin approves it.

import React, { useMemo, useState } from 'react';
import { CheckCircle2, CircleAlert, Copy, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  AdminOnlyNote,
  Banner,
  Card,
  NumberField,
  PageLoading,
  StatusChip,
  TextField,
  buttonDanger,
  buttonPrimary,
  buttonSecondary,
  inputClass,
  td,
  th,
  useReport,
} from '@/components/admin/ui';
import {
  formatDate,
  formatMoney,
  formatNumber,
  formatSignedPct,
  isIsoDate,
  missingCosts,
  priceListDisplayStatus,
  priceListValidTo,
} from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';
import type { PriceListVersion, Rates } from '@/lib/pike-types';

const RATE_ROWS: Array<{ key: keyof Rates; label: string; unit: string; money?: boolean }> = [
  { key: 'labourPerHour', label: 'Labour', unit: 'per hour', money: true },
  { key: 'machinePerHour', label: 'Machine', unit: 'per hour', money: true },
  { key: 'setupMinutesPerColour', label: 'Setup', unit: 'minutes per colour' },
  { key: 'labourSecondsPerSwatch', label: 'Labour', unit: 'seconds per swatch' },
  { key: 'machineSecondsPerSwatch', label: 'Machine', unit: 'seconds per swatch' },
  { key: 'markupPct', label: 'Markup', unit: '% on cost' },
  { key: 'handlingPerDelivery', label: 'Handling', unit: 'per delivery', money: true },
  { key: 'handlingPerUnit', label: 'Handling', unit: 'per book', money: true },
];

const factor = (v: number) => v.toFixed(2);
const pct = (v: number) => `${formatNumber(v)}%`;
const minutes = (v: number) => `${formatNumber(v)} min`;

/** '1 Dec 2026, 16:00' from '2026-12-01T16:00:00'. */
function formatDateTime(iso: string): string {
  const time = iso.slice(11, 16);
  return time ? `${formatDate(iso.slice(0, 10))}, ${time}` : formatDate(iso.slice(0, 10));
}

/** Replaces the row with this id, or adds it (missing values start empty) if the list has none. */
function upsertRow<T extends object, K extends keyof T>(rows: T[], key: K, id: T[K], blank: T, patch: Partial<T>): T[] {
  return rows.some((r) => r[key] === id)
    ? rows.map((r) => (r[key] === id ? { ...r, ...patch } : r))
    : [...rows, { ...blank, ...patch }];
}

function newBandId(): string {
  return `band-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function NameCell({ name, active }: { name: string; active: boolean }) {
  return (
    <td className={`${td} pl-0 font-medium text-on-surface`}>
      {name}
      {!active && <span className="ml-1.5 text-xs font-normal text-on-surface-variant">(inactive)</span>}
    </td>
  );
}

export default function PriceListsPage() {
  const {
    state,
    hydrated,
    isAdmin,
    userName,
    pushToast,
    copyPriceListToDraft,
    updateDraftPriceList,
    approvePriceList,
    deleteDraftPriceList,
  } = usePikeStore();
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
      headerLeft={<h1 className="text-xl font-bold font-headline text-primary tracking-tight">Price lists</h1>}
      footerText="A quote is priced with the list valid on the day it is sent. Sent quotes keep their saved prices."
      maxWidthClass="max-w-[1440px]"
    >
      {children}
    </AppShell>
  );

  if (!hydrated) return shell(<PageLoading />);
  if (!selected) return shell(<p className="text-sm text-on-surface-variant">There are no price lists in data/price-lists.json.</p>);

  const status = priceListDisplayStatus(selected, state.priceLists, today);
  const editable = isAdmin && selected.status === 'draft';
  const readOnly = !editable;
  const validTo = priceListValidTo(selected, state.priceLists);
  const missing = selected.status === 'draft' ? missingCosts(selected, state.catalogue) : [];
  const { catalogue } = state;

  const edit = (updater: (prev: PriceListVersion) => PriceListVersion) =>
    report(updateDraftPriceList(selected.id, updater));

  const handleCopy = () => {
    const draft = copyPriceListToDraft(selected.id);
    if (!draft) {
      pushToast('Only an admin can copy a price list.', 'error');
      return;
    }
    setSelectedId(draft.id);
    pushToast(`"${draft.name}" created as a draft. Change its costs, then ask another admin to approve it.`, 'success');
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete the draft "${selected.name}"? This cannot be undone.`)) return;
    const result = deleteDraftPriceList(selected.id);
    report(result);
    if (result.ok) setSelectedId(null);
  };

  const meta = [
    validTo
      ? `Valid from ${formatDate(selected.validFrom)} to ${formatDate(validTo)}`
      : `Valid from ${formatDate(selected.validFrom)}`,
    `Created by ${userName(selected.createdBy)}`,
    selected.approvedBy
      ? `Approved by ${userName(selected.approvedBy)}${selected.approvedAt ? ` on ${formatDateTime(selected.approvedAt)}` : ''}`
      : 'Not approved yet',
  ].join(' · ');

  const bandMins = selected.leadTimeBands.map((b) => b.minWorkingDays).filter((n) => Number.isFinite(n));
  const shortest = bandMins.length ? Math.min(...bandMins) : null;
  const bands = readOnly
    ? [...selected.leadTimeBands].sort((a, b) => b.minWorkingDays - a.minWorkingDays)
    : selected.leadTimeBands;

  return shell(
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Versions */}
      <nav aria-label="Price list versions" className="lg:w-64 shrink-0">
        <h2 className="text-sm font-bold font-headline text-on-surface mb-3">Versions</h2>
        <ul className="space-y-2.5">
          {lists.map((list) => {
            const isSelected = list.id === selected.id;
            const listStatus = priceListDisplayStatus(list, state.priceLists, today);
            const to = priceListValidTo(list, state.priceLists);
            return (
              <li key={list.id}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(list.id)}
                  className={`w-full text-left p-3 rounded-xl bg-surface-container-lowest transition-colors duration-150 ${
                    isSelected
                      ? 'border-2 border-primary-container shadow-sm'
                      : 'border border-outline-variant/70 hover:bg-surface-container'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-sm truncate ${
                        isSelected ? 'font-bold text-primary' : listStatus === 'Retired' ? 'font-semibold text-on-surface-variant' : 'font-semibold text-on-surface'
                      }`}
                    >
                      {list.name}
                    </span>
                    <StatusChip status={listStatus} />
                  </span>
                  <span className="block text-xs text-on-surface-variant">
                    {to ? `${formatDate(list.validFrom)} to ${formatDate(to)}` : `valid from ${formatDate(list.validFrom)}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Selected version */}
      <div className="flex-1 min-w-0 space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-extrabold font-headline text-on-surface tracking-tight">{selected.name}</h2>
              <StatusChip status={status} />
            </div>
            <p className="mt-1.5 text-sm text-on-surface-variant">{meta}</p>
            {readOnly && selected.notes && <p className="mt-1 text-sm text-on-surface-variant">{selected.notes}</p>}
          </div>
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2">
              {selected.status === 'draft' && (
                <>
                  <button type="button" onClick={handleDelete} className={buttonDanger}>
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Delete draft
                  </button>
                  <button type="button" onClick={() => report(approvePriceList(selected.id))} className={buttonPrimary}>
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    Approve
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className={selected.status === 'draft' ? buttonSecondary : buttonPrimary}
              >
                <Copy className="w-4 h-4" aria-hidden="true" />
                Copy to new draft
              </button>
            </div>
          )}
        </header>

        {!isAdmin && <AdminOnlyNote what="price lists" />}

        {selected.status === 'draft' ? (
          <Banner>
            This draft is not used for pricing. Changes save when you leave a field. It goes live on its
            &ldquo;valid from&rdquo; date once every cost is filled in and another admin approves it (not{' '}
            {userName(selected.createdBy)}, who created it).
          </Banner>
        ) : (
          <Banner>
            {status} price lists are read-only. Quotes priced with this list never change. To change a price, copy it
            to a new draft. A draft goes live only when every cost is filled in and another admin approves it.
          </Banner>
        )}

        {selected.status === 'draft' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card title="Draft details">
              {editable ? (
                <div className="space-y-4">
                  <div>
                    <TextField
                      label="Name"
                      value={selected.name}
                      required
                      onCommit={(name) => edit((l) => ({ ...l, name }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="valid-from" className="block text-xs font-medium text-on-surface-variant mb-1.5">
                      Valid from
                    </label>
                    <input
                      id="valid-from"
                      type="date"
                      value={selected.validFrom}
                      min={today}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (isIsoDate(value) && value !== selected.validFrom) edit((l) => ({ ...l, validFrom: value }));
                      }}
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <TextField
                      label="Notes"
                      multiline
                      value={selected.notes}
                      onCommit={(notes) => edit((l) => ({ ...l, notes }))}
                    />
                  </div>
                </div>
              ) : (
                <dl className="space-y-2 text-sm">
                  <div className="flex gap-2">
                    <dt className="text-on-surface-variant w-24 shrink-0">Valid from</dt>
                    <dd>{formatDate(selected.validFrom)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-on-surface-variant w-24 shrink-0">Notes</dt>
                    <dd>{selected.notes || '—'}</dd>
                  </div>
                </dl>
              )}
            </Card>

            <Card title="Before it can go live">
              <ul className="space-y-2 text-sm">
                {missing.length === 0 ? (
                  <li className="flex items-start gap-2 text-success">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    Every cost is filled in.
                  </li>
                ) : (
                  missing.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-on-surface">
                      <CircleAlert className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                      <span>
                        <span className="sr-only">Missing: </span>
                        {item}
                      </span>
                    </li>
                  ))
                )}
                {selected.validFrom < today ? (
                  <li className="flex items-start gap-2 text-on-surface">
                    <CircleAlert className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
                    &ldquo;Valid from&rdquo; is in the past: choose {formatDate(today)} or later.
                  </li>
                ) : (
                  <li className="flex items-start gap-2 text-success">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    &ldquo;Valid from&rdquo; is today or later.
                  </li>
                )}
                <li className="flex items-start gap-2 text-on-surface-variant">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  Needs approval by an admin other than {userName(selected.createdBy)}.
                </li>
              </ul>
            </Card>
          </div>
        )}

        <div className={`grid grid-cols-1 gap-6 ${editable ? '2xl:grid-cols-2' : 'xl:grid-cols-2'}`}>
          {/* Rates */}
          <Card title="Rates">
            <table className="w-full text-sm border-collapse">
              <tbody className="divide-y divide-outline-variant/50">
                {RATE_ROWS.map((row) => {
                  const value = selected.rates?.[row.key];
                  const margin =
                    row.key === 'markupPct' && Number.isFinite(value) ? (value / (100 + value)) * 100 : null;
                  return (
                    <tr key={row.key}>
                      <td className="py-2 pr-4 text-on-surface-variant">{row.label}</td>
                      <td className="py-2 text-right font-medium text-on-surface tabular-nums">
                        <NumberField
                          label={`${row.label} ${row.unit}`}
                          hideLabel
                          readOnly={readOnly}
                          value={value}
                          prefix={row.money ? '£' : undefined}
                          suffix={row.unit}
                          display={(v) => `${row.money ? formatMoney(v) : formatNumber(v)}${row.key === 'markupPct' ? '' : ' '}${row.unit}`}
                          onCommit={(v) => edit((l) => ({ ...l, rates: { ...l.rates, [row.key]: v as number } }))}
                        />
                        {margin !== null && (
                          <span className={readOnly ? '' : 'ml-1 text-xs text-on-surface-variant'}>
                            {' '}
                            (a {formatNumber(margin, 0)}% margin)
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          {/* Fabric types */}
          <Card title="Fabric types">
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-left">
                    <th className={`${th} pl-0`}>Type</th>
                    <th className={`${th} text-right`}>Handling factor</th>
                    <th className={`${th} text-right`}>Waste</th>
                    <th className={`${th} pr-0 text-right`}>Per metre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50">
                  {catalogue.fabricTypes.map((type) => {
                    const cost = selected.fabricTypeCosts.find((c) => c.fabricTypeId === type.id);
                    const set = (patch: Partial<(typeof selected.fabricTypeCosts)[number]>) =>
                      edit((l) => ({
                        ...l,
                        fabricTypeCosts: upsertRow(
                          l.fabricTypeCosts,
                          'fabricTypeId',
                          type.id,
                          { fabricTypeId: type.id, handlingFactor: NaN, wastePct: NaN, pricePerMetre: null },
                          patch,
                        ),
                      }));
                    return (
                      <tr key={type.id}>
                        <NameCell name={type.name} active={type.active} />
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${type.name} handling factor`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.handlingFactor}
                            display={factor}
                            onCommit={(v) => set({ handlingFactor: v as number })}
                          />
                        </td>
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${type.name} waste`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.wastePct}
                            suffix="%"
                            widthClass="w-16"
                            display={pct}
                            onCommit={(v) => set({ wastePct: v as number })}
                          />
                        </td>
                        <td className={`${td} pr-0 text-right font-medium`}>
                          <NumberField
                            label={`${type.name} price per metre if Pike supplies`}
                            hideLabel
                            readOnly={readOnly}
                            allowEmpty
                            placeholder="None"
                            value={cost?.pricePerMetre}
                            prefix="£"
                            display={formatMoney}
                            onCommit={(v) => set({ pricePerMetre: v })}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-on-surface-variant">
              The price per metre is charged only when Pike supplies the fabric.
              {editable && ' Leave it empty if Pike never supplies that fabric type.'}
            </p>
          </Card>

          {/* Book formats */}
          <Card title="Book formats">
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-left">
                    <th className={`${th} pl-0`}>Format</th>
                    <th className={`${th} text-right`}>Book cost</th>
                    <th className={`${th} text-right`}>Assembly</th>
                    <th className={`${th} pr-0 text-right`}>One-off setup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50">
                  {catalogue.bookFormats.map((format) => {
                    const cost = selected.formatCosts.find((c) => c.formatId === format.id);
                    const set = (patch: Partial<(typeof selected.formatCosts)[number]>) =>
                      edit((l) => ({
                        ...l,
                        formatCosts: upsertRow(
                          l.formatCosts,
                          'formatId',
                          format.id,
                          { formatId: format.id, unitCost: NaN, assemblyMinutes: NaN, setupCharge: NaN },
                          patch,
                        ),
                      }));
                    return (
                      <tr key={format.id}>
                        <NameCell name={format.name} active={format.active} />
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${format.name} book cost`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.unitCost}
                            prefix="£"
                            display={formatMoney}
                            onCommit={(v) => set({ unitCost: v as number })}
                          />
                        </td>
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${format.name} assembly minutes`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.assemblyMinutes}
                            suffix="min"
                            widthClass="w-16"
                            display={minutes}
                            onCommit={(v) => set({ assemblyMinutes: v as number })}
                          />
                        </td>
                        <td className={`${td} pr-0 text-right font-medium`}>
                          <NumberField
                            label={`${format.name} one-off setup`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.setupCharge}
                            prefix="£"
                            display={formatMoney}
                            onCommit={(v) => set({ setupCharge: v as number })}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Swatch shapes */}
          <Card title="Swatch shapes">
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-left">
                    <th className={`${th} pl-0`}>Shape</th>
                    <th className={`${th} text-right`}>Time factor</th>
                    <th className={`${th} text-right`}>Extra waste</th>
                    <th className={`${th} pr-0 text-right`}>One-off tooling</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50">
                  {catalogue.swatchShapes.map((shape) => {
                    const cost = selected.shapeCosts.find((c) => c.shapeId === shape.id);
                    const set = (patch: Partial<(typeof selected.shapeCosts)[number]>) =>
                      edit((l) => ({
                        ...l,
                        shapeCosts: upsertRow(
                          l.shapeCosts,
                          'shapeId',
                          shape.id,
                          { shapeId: shape.id, timeFactor: NaN, extraWastePct: NaN, toolingCharge: NaN },
                          patch,
                        ),
                      }));
                    return (
                      <tr key={shape.id}>
                        <NameCell name={shape.name} active={shape.active} />
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${shape.name} time factor`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.timeFactor}
                            display={factor}
                            onCommit={(v) => set({ timeFactor: v as number })}
                          />
                        </td>
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${shape.name} extra waste`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.extraWastePct}
                            suffix="%"
                            widthClass="w-16"
                            display={pct}
                            onCommit={(v) => set({ extraWastePct: v as number })}
                          />
                        </td>
                        <td className={`${td} pr-0 text-right font-medium`}>
                          <NumberField
                            label={`${shape.name} one-off tooling`}
                            hideLabel
                            readOnly={readOnly}
                            value={cost?.toolingCharge}
                            prefix="£"
                            display={formatMoney}
                            onCommit={(v) => set({ toolingCharge: v as number })}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Shipping zones */}
          <Card title="Shipping zones">
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-left">
                    <th className={`${th} pl-0`}>Zone</th>
                    <th className={`${th} text-right`}>Per delivery</th>
                    <th className={`${th} pr-0 text-right`}>Per book</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50">
                  {catalogue.shippingZones.map((zone) => {
                    const rate = selected.shippingRates.find((r) => r.zoneId === zone.id);
                    const set = (patch: Partial<(typeof selected.shippingRates)[number]>) =>
                      edit((l) => ({
                        ...l,
                        shippingRates: upsertRow(
                          l.shippingRates,
                          'zoneId',
                          zone.id,
                          { zoneId: zone.id, chargePerDelivery: NaN, chargePerUnit: NaN },
                          patch,
                        ),
                      }));
                    return (
                      <tr key={zone.id}>
                        <NameCell name={zone.name} active={zone.active} />
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${zone.name} charge per delivery`}
                            hideLabel
                            readOnly={readOnly}
                            value={rate?.chargePerDelivery}
                            prefix="£"
                            display={formatMoney}
                            onCommit={(v) => set({ chargePerDelivery: v as number })}
                          />
                        </td>
                        <td className={`${td} pr-0 text-right font-medium`}>
                          <NumberField
                            label={`${zone.name} charge per book`}
                            hideLabel
                            readOnly={readOnly}
                            value={rate?.chargePerUnit}
                            prefix="£"
                            display={formatMoney}
                            onCommit={(v) => set({ chargePerUnit: v as number })}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Lead-time bands */}
          <Card
            title="Lead-time bands"
            actions={
              editable ? (
                <button
                  type="button"
                  onClick={() =>
                    edit((l) => ({
                      ...l,
                      leadTimeBands: [...l.leadTimeBands, { id: newBandId(), band: '', minWorkingDays: NaN, surchargePct: NaN }],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary-container hover:text-primary"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add band
                </button>
              ) : undefined
            }
          >
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant text-left">
                    <th className={`${th} pl-0`}>Band</th>
                    <th className={`${th} text-right`}>Working days</th>
                    <th className={`${th} ${editable ? '' : 'pr-0'} text-right`}>Surcharge</th>
                    {editable && (
                      <th className={`${th} pr-0`}>
                        <span className="sr-only">Remove</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/50">
                  {bands.map((band, index) => {
                    const name = band.band || `Band ${index + 1}`;
                    const set = (patch: Partial<typeof band>) =>
                      edit((l) => ({
                        ...l,
                        leadTimeBands: l.leadTimeBands.map((b) => (b.id === band.id ? { ...b, ...patch } : b)),
                      }));
                    return (
                      <tr key={band.id}>
                        <td className={`${td} pl-0 font-medium text-on-surface`}>
                          <TextField
                            label={`${name} band name`}
                            hideLabel
                            readOnly={readOnly}
                            value={band.band}
                            required
                            widthClass="w-32"
                            onCommit={(v) => set({ band: v })}
                          />
                        </td>
                        <td className={`${td} text-right`}>
                          <NumberField
                            label={`${name} minimum working days`}
                            hideLabel
                            readOnly={readOnly}
                            value={band.minWorkingDays}
                            suffix="or more"
                            widthClass="w-16"
                            display={(v) => `${formatNumber(v)} or more`}
                            onCommit={(v) => set({ minWorkingDays: v as number })}
                          />
                        </td>
                        <td className={`${td} ${editable ? '' : 'pr-0'} text-right font-medium`}>
                          <NumberField
                            label={`${name} surcharge`}
                            hideLabel
                            readOnly={readOnly}
                            value={band.surchargePct}
                            suffix="%"
                            widthClass="w-16"
                            display={formatSignedPct}
                            onCommit={(v) => set({ surchargePct: v as number })}
                          />
                        </td>
                        {editable && (
                          <td className={`${td} pr-0 text-right`}>
                            <button
                              type="button"
                              onClick={() =>
                                edit((l) => ({ ...l, leadTimeBands: l.leadTimeBands.filter((b) => b.id !== band.id) }))
                              }
                              aria-label={`Remove ${name}`}
                              className="p-1 rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-on-surface-variant">
              {shortest !== null
                ? `Under ${formatNumber(shortest)} working days cannot be quoted.`
                : 'No bands yet: nothing can be quoted with this list.'}
            </p>
          </Card>
        </div>
      </div>
    </div>,
  );
}
