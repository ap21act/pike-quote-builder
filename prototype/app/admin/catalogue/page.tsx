'use client';

// Admin: catalogue. What exists (book formats, swatch shapes, shipping zones, fabric types, end
// uses), with no prices: their costs are in each price list.

import React from 'react';
import { Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  AdminOnlyNote,
  Banner,
  Card,
  CheckboxField,
  NumberField,
  PageLoading,
  SelectField,
  TextField,
  td,
  th,
  useReport,
} from '@/components/admin/ui';
import { pageFit } from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';
import type { BookFormatConfig, Catalogue, SwatchShapeConfig } from '@/lib/pike-types';

/** The swatch used for the "Fits" sanity check: a 150 mm square. */
const CHECK_SWATCH_MM = 150;

const ICON_KEYS: Array<{ value: SwatchShapeConfig['iconKey']; label: string }> = [
  { value: 'Rectangle', label: 'Rectangle' },
  { value: 'Circle', label: 'Circle' },
  { value: 'Oval', label: 'Oval' },
  { value: 'Triangle', label: 'Triangle' },
];

type LayoutKey = (keyof BookFormatConfig & `${string}Mm`) | 'pages';

/** The page layout, in table columns. A column with several fields shows them side by side. */
const LAYOUT_COLUMNS: Array<{ header: string; fields: Array<{ key: LayoutKey; label: string }> }> = [
  { header: 'Width', fields: [{ key: 'pageWidthMm', label: 'page width (mm)' }] },
  { header: 'Height', fields: [{ key: 'pageHeightMm', label: 'page height (mm)' }] },
  {
    header: 'Margins: top, bottom, left, right',
    fields: [
      { key: 'marginTopMm', label: 'top margin (mm)' },
      { key: 'marginBottomMm', label: 'bottom margin (mm)' },
      { key: 'marginLeftMm', label: 'left margin (mm)' },
      { key: 'marginRightMm', label: 'right margin (mm)' },
    ],
  },
  {
    header: 'Gaps: rows, columns',
    fields: [
      { key: 'gapRowMm', label: 'gap between rows (mm)' },
      { key: 'gapColMm', label: 'gap between columns (mm)' },
    ],
  },
  { header: 'Pages', fields: [{ key: 'pages', label: 'pages' }] },
];

type ListKey = 'bookFormats' | 'swatchShapes' | 'shippingZones' | 'fabricTypes' | 'endUses';

function patchRow<K extends ListKey>(c: Catalogue, key: K, id: string, patch: Partial<Catalogue[K][number]>): Catalogue {
  const rows = c[key] as Array<Catalogue[K][number]>;
  return { ...c, [key]: rows.map((row) => (row.id === id ? { ...row, ...patch } : row)) };
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** 'IV, HS, KW' → ['IV', 'HS', 'KW'] */
function parseAreas(text: string): string[] {
  return Array.from(new Set(text.split(/[\s,;]+/).map((a) => a.trim().toUpperCase()).filter(Boolean)));
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary bg-secondary-container/70 hover:bg-secondary-container transition-colors"
    >
      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}

const headRow = 'bg-surface-container-low/60 border-y border-outline-variant text-left';

export default function CataloguePage() {
  const { state, hydrated, isAdmin, updateCatalogue } = usePikeStore();
  const report = useReport();

  const shell = (children: React.ReactNode) => (
    <AppShell
      headerLeft={<h1 className="text-xl font-bold font-headline text-primary tracking-tight">Catalogue</h1>}
      footerText="The catalogue says what exists. What it costs is in the price lists."
      maxWidthClass="max-w-[1440px]"
    >
      {children}
    </AppShell>
  );

  if (!hydrated) return shell(<PageLoading />);

  const readOnly = !isAdmin;
  const { catalogue } = state;
  const change = (updater: (c: Catalogue) => Catalogue) => report(updateCatalogue(updater));
  const patch = <K extends ListKey>(key: K, id: string, values: Partial<Catalogue[K][number]>) =>
    change((c) => patchRow(c, key, id, values));

  const addFormat = () =>
    change((c) => {
      // Start from an existing layout so the new format has sensible margins and gaps.
      const template = c.bookFormats.find((f) => !f.isCustom) ?? c.bookFormats.at(0);
      const blank = {
        pageWidthMm: 0,
        pageHeightMm: 0,
        marginTopMm: 0,
        marginBottomMm: 0,
        marginLeftMm: 0,
        marginRightMm: 0,
        gapRowMm: 0,
        gapColMm: 0,
        pages: 0,
      };
      const format: BookFormatConfig = {
        ...blank,
        ...template,
        id: newId('fmt'),
        code: 'NEW',
        name: 'New book format',
        isCustom: false,
        active: true,
      };
      return { ...c, bookFormats: [...c.bookFormats, format] };
    });

  return shell(
    <>
      <div className="space-y-3">
        <p className="text-sm text-on-surface-variant max-w-3xl">
          What Pike can make and where it delivers. No prices here: each price list has the costs for these items.
          {isAdmin && ' Changes save when you leave a field.'}
        </p>
        {!isAdmin && <AdminOnlyNote what="the catalogue" />}
        <Banner>
          Adding a format, shape, zone or fabric type here is not enough to quote it: the live price list needs its costs
          too. Edit a draft price list and approve it.
        </Banner>
      </div>

      {/* Book formats */}
      <Card
        title="Book formats"
        description={`Sizes in mm. "Fits" is how many ${CHECK_SWATCH_MM} mm square swatches fit in the book (columns × rows × pages): a quick check of the layout.`}
        actions={isAdmin ? <AddButton label="Add book format" onClick={addFormat} /> : undefined}
        flush
      >
        <div className="px-6 pb-4">
          <Banner tone="warning">
            Page layouts are not versioned: editing one changes the swatch limit for every draft quote at once. Sent
            quotes keep their saved prices.
          </Banner>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className={headRow}>
                <th className={`${th} pl-6`}>Code and name</th>
                {LAYOUT_COLUMNS.map((column) => (
                  <th key={column.header} className={`${th} px-1.5 whitespace-normal ${column.fields.length > 1 ? 'text-center' : 'text-right'}`}>
                    {column.header}
                  </th>
                ))}
                <th className={th}>Custom</th>
                <th className={th}>Active</th>
                <th className={`${th} pr-6 text-right`}>Fits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {catalogue.bookFormats.map((format) => {
                const fit = pageFit(format, CHECK_SWATCH_MM, CHECK_SWATCH_MM);
                const name = format.name || format.code;
                return (
                  <tr key={format.id}>
                    <td className={`${td} pl-6`}>
                      <div className="flex flex-col gap-1">
                        <TextField
                          label={`${name} code`}
                          hideLabel
                          mono
                          required
                          readOnly={readOnly}
                          widthClass="w-20"
                          value={format.code}
                          onCommit={(code) => patch('bookFormats', format.id, { code })}
                        />
                        <span className="font-medium">
                          <TextField
                            label={`${format.code} name`}
                            hideLabel
                            required
                            readOnly={readOnly}
                            widthClass="w-36"
                            value={format.name}
                            onCommit={(value) => patch('bookFormats', format.id, { name: value })}
                          />
                        </span>
                      </div>
                    </td>
                    {LAYOUT_COLUMNS.map((column) => (
                      <td key={column.header} className={`${td} px-1.5 whitespace-nowrap ${column.fields.length > 1 ? 'text-center' : 'text-right'}`}>
                        {column.fields.map((f, i) => (
                          <React.Fragment key={f.key}>
                            {i > 0 && <span className="text-on-surface-variant">{readOnly ? ' / ' : ' '}</span>}
                            <NumberField
                              label={`${name} ${f.label}`}
                              hideLabel
                              readOnly={readOnly}
                              widthClass="w-11"
                              value={format[f.key]}
                              onCommit={(v) => patch('bookFormats', format.id, { [f.key]: v as number })}
                            />
                          </React.Fragment>
                        ))}
                      </td>
                    ))}
                    <td className={td}>
                      {readOnly ? (
                        <span>{format.isCustom ? 'Yes' : 'No'}</span>
                      ) : (
                        <CheckboxField
                          label={`${name} is a custom size (page size entered per quote)`}
                          hideLabel
                          checked={format.isCustom}
                          onChange={(isCustom) => patch('bookFormats', format.id, { isCustom })}
                        />
                      )}
                    </td>
                    <td className={td}>
                      <CheckboxField
                        label={`${name} active`}
                        hideLabel
                        readOnly={readOnly}
                        checked={format.active}
                        onChange={(active) => patch('bookFormats', format.id, { active })}
                      />
                    </td>
                    <td className={`${td} pr-6 text-right tabular-nums`}>
                      {format.isCustom ? (
                        <span className="text-on-surface-variant">Per quote</span>
                      ) : (
                        <>
                          <span className={`font-semibold ${fit.capacity === 0 ? 'text-error' : 'text-on-surface'}`}>
                            {fit.capacity}
                          </span>
                          <span className="block text-xs text-on-surface-variant" title="Columns × rows × pages">
                            {fit.cols} × {fit.rows} × {fit.pages}
                          </span>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Swatch shapes */}
        <Card
          title="Swatch shapes"
          actions={
            isAdmin ? (
              <AddButton
                label="Add shape"
                onClick={() =>
                  change((c) => ({
                    ...c,
                    swatchShapes: [
                      ...c.swatchShapes,
                      { id: newId('shape'), name: 'New shape', iconKey: ICON_KEYS[0].value, active: true },
                    ],
                  }))
                }
              />
            ) : undefined
          }
          flush
        >
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className={headRow}>
                <th className={`${th} pl-6`}>Name</th>
                <th className={th}>Icon</th>
                <th className={`${th} pr-6`}>Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {catalogue.swatchShapes.map((shape) => (
                <tr key={shape.id}>
                  <td className={`${td} pl-6 font-medium`}>
                    <TextField
                      label={`${shape.name} name`}
                      hideLabel
                      required
                      readOnly={readOnly}
                      widthClass="w-48"
                      value={shape.name}
                      onCommit={(value) => patch('swatchShapes', shape.id, { name: value })}
                    />
                  </td>
                  <td className={td}>
                    {readOnly ? (
                      <span>{shape.iconKey}</span>
                    ) : (
                      <SelectField
                        label={`${shape.name} icon`}
                        hideLabel
                        value={shape.iconKey}
                        options={ICON_KEYS}
                        onChange={(iconKey) => patch('swatchShapes', shape.id, { iconKey })}
                      />
                    )}
                  </td>
                  <td className={`${td} pr-6`}>
                    <CheckboxField
                      label={`${shape.name} active`}
                      hideLabel
                      readOnly={readOnly}
                      checked={shape.active}
                      onChange={(active) => patch('swatchShapes', shape.id, { active })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* Fabric types */}
        <Card
          title="Fabric types"
          actions={
            isAdmin ? (
              <AddButton
                label="Add fabric type"
                onClick={() =>
                  change((c) => ({
                    ...c,
                    fabricTypes: [...c.fabricTypes, { id: newId('fabric'), name: 'New fabric type', active: true }],
                  }))
                }
              />
            ) : undefined
          }
          flush
        >
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className={headRow}>
                <th className={`${th} pl-6`}>Name</th>
                <th className={`${th} pr-6`}>Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {catalogue.fabricTypes.map((type) => (
                <tr key={type.id}>
                  <td className={`${td} pl-6 font-medium`}>
                    <TextField
                      label={`${type.name} name`}
                      hideLabel
                      required
                      readOnly={readOnly}
                      widthClass="w-56"
                      value={type.name}
                      onCommit={(value) => patch('fabricTypes', type.id, { name: value })}
                    />
                  </td>
                  <td className={`${td} pr-6`}>
                    <CheckboxField
                      label={`${type.name} active`}
                      hideLabel
                      readOnly={readOnly}
                      checked={type.active}
                      onChange={(active) => patch('fabricTypes', type.id, { active })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {/* Shipping zones */}
      <Card
        title="Shipping zones"
        description="Postcode areas are the letters at the start of a postcode. A postcode whose area no zone lists goes to the default zone."
        actions={
          isAdmin ? (
            <AddButton
              label="Add zone"
              onClick={() =>
                change((c) => ({
                  ...c,
                  shippingZones: [
                    ...c.shippingZones,
                    { id: newId('zone'), code: 'NEW_ZONE', name: 'New zone', postcodeAreas: [], isDefault: false, active: true },
                  ],
                }))
              }
            />
          ) : undefined
        }
        flush
      >
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className={headRow}>
                <th className={`${th} pl-6`}>Code</th>
                <th className={th}>Name</th>
                <th className={th}>Postcode areas</th>
                <th className={th}>Default zone</th>
                <th className={`${th} pr-6`}>Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {catalogue.shippingZones.map((zone) => (
                <tr key={zone.id}>
                  <td className={`${td} pl-6`}>
                    <TextField
                      label={`${zone.name} code`}
                      hideLabel
                      mono
                      required
                      readOnly={readOnly}
                      widthClass="w-36"
                      value={zone.code}
                      onCommit={(code) => patch('shippingZones', zone.id, { code })}
                    />
                  </td>
                  <td className={`${td} font-medium`}>
                    <TextField
                      label={`${zone.code} name`}
                      hideLabel
                      required
                      readOnly={readOnly}
                      widthClass="w-40"
                      value={zone.name}
                      onCommit={(value) => patch('shippingZones', zone.id, { name: value })}
                    />
                  </td>
                  <td className={td}>
                    {readOnly && zone.postcodeAreas.length === 0 ? (
                      <span className="text-on-surface-variant">{zone.isDefault ? 'Every other area' : '—'}</span>
                    ) : (
                      <TextField
                        label={`${zone.name} postcode areas, separated by commas`}
                        hideLabel
                        readOnly={readOnly}
                        widthClass="w-full min-w-56"
                        placeholder={zone.isDefault ? 'Every other area' : 'e.g. IV, HS, KW'}
                        value={zone.postcodeAreas.join(', ')}
                        onCommit={(text) => patch('shippingZones', zone.id, { postcodeAreas: parseAreas(text) })}
                      />
                    )}
                  </td>
                  <td className={td}>
                    {readOnly ? (
                      <span>{zone.isDefault ? 'Yes' : 'No'}</span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <input
                          id={`default-zone-${zone.id}`}
                          type="radio"
                          name="default-zone"
                          checked={zone.isDefault}
                          onChange={() =>
                            change((c) => ({
                              ...c,
                              shippingZones: c.shippingZones.map((z) => ({ ...z, isDefault: z.id === zone.id })),
                            }))
                          }
                          className="w-4 h-4 accent-primary-container"
                        />
                        <label htmlFor={`default-zone-${zone.id}`} className="sr-only">
                          {zone.name} is the default zone
                        </label>
                      </span>
                    )}
                  </td>
                  <td className={`${td} pr-6`}>
                    <CheckboxField
                      label={`${zone.name} active`}
                      hideLabel
                      readOnly={readOnly}
                      checked={zone.active}
                      onChange={(active) => patch('shippingZones', zone.id, { active })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* End uses */}
      <Card
        title="End uses"
        description="What the customer's books are for. Shown on the quote; it does not change the price."
        actions={
          isAdmin ? (
            <AddButton
              label="Add end use"
              onClick={() =>
                change((c) => ({
                  ...c,
                  endUses: [...c.endUses, { id: newId('eu'), name: 'New end use', active: true }],
                }))
              }
            />
          ) : undefined
        }
        flush
      >
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className={headRow}>
              <th className={`${th} pl-6`}>Name</th>
              <th className={`${th} pr-6 w-32`}>Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/50">
            {catalogue.endUses.map((use) => (
              <tr key={use.id}>
                <td className={`${td} pl-6 font-medium`}>
                  <TextField
                    label={`${use.name} name`}
                    hideLabel
                    required
                    readOnly={readOnly}
                    widthClass="w-full max-w-md"
                    value={use.name}
                    onCommit={(value) => patch('endUses', use.id, { name: value })}
                  />
                </td>
                <td className={`${td} pr-6`}>
                  <CheckboxField
                    label={`${use.name} active`}
                    hideLabel
                    readOnly={readOnly}
                    checked={use.active}
                    onChange={(active) => patch('endUses', use.id, { active })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>,
  );
}
