'use client';

import React, { useRef, useState } from 'react';
import { Download, FileUp, ChevronDown } from 'lucide-react';

interface ImportExportGroupProps {
  importLabel?: string;
  exportLabel?: string;
  onImportFile?: (file: File) => void;
  onImportClick?: () => void;
  onExportExcel: () => void;
  onExportJson: () => void;
}

export function ImportExportGroup({
  importLabel = 'Import Excel / JSON',
  exportLabel = 'Export Excel / JSON',
  onImportFile,
  onImportClick,
  onExportExcel,
  onExportJson,
}: ImportExportGroupProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="relative inline-flex items-center rounded-lg border border-outline-variant bg-surface-container-lowest">
      {(onImportFile || onImportClick) && (
        <>
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls,.csv,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && onImportFile) {
            onImportFile(file);
          }
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => {
          if (onImportClick) {
            onImportClick();
          } else {
            fileRef.current?.click();
          }
        }}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-on-surface hover:bg-surface-container transition-colors rounded-l-lg whitespace-nowrap shrink-0"
      >
        <FileUp className="w-4 h-4" />
        <span>{importLabel}</span>
      </button>
      <div className="w-px h-5 bg-outline-variant" />
        </>
      )}
      <div className="relative">
        <button
          type="button"
          onClick={() => setExportOpen((o) => !o)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap shrink-0 ${
            onImportFile || onImportClick ? 'rounded-r-lg' : 'rounded-lg'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>{exportLabel}</span>
          <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant" />
        </button>
        {exportOpen && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setExportOpen(false)} />
            <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-lg z-30 py-1">
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportExcel();
                }}
                className="w-full text-left px-3.5 py-2 text-sm text-on-surface hover:bg-surface-container transition-colors"
              >
                Export Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportOpen(false);
                  onExportJson();
                }}
                className="w-full text-left px-3.5 py-2 text-sm text-on-surface hover:bg-surface-container transition-colors"
              >
                Export JSON (.json)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
