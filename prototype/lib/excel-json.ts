import * as XLSX from 'xlsx';

export function exportAsJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.json') ? filename : `${filename}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAsExcel(
  filename: string,
  sheets: Array<{ name: string; rows: Array<Record<string, unknown>> }>
): void {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(sheet.rows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  const outName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, outName);
}

export async function parseImportedFile(file: File): Promise<{
  fileName: string;
  format: 'xlsx' | 'json';
  sheetName: string;
  rows: Array<Record<string, unknown>>;
}> {
  const name = file.name;
  if (name.toLowerCase().endsWith('.json')) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const rows: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.rows)
        ? parsed.rows
        : Array.isArray(parsed?.data)
          ? parsed.data
          : [parsed];
    return {
      fileName: name,
      format: 'json',
      sheetName: 'json_array',
      rows: rows.filter((r: unknown): r is Record<string, unknown> => Boolean(r && typeof r === 'object')),
    };
  }

  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0] || 'Sheet1';
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  return {
    fileName: name,
    format: 'xlsx',
    sheetName,
    rows,
  };
}
