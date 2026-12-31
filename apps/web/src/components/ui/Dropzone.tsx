'use client';

import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

export default function CsvDropzone({
  label,
  description,
  dragTargetKey,
  activeDragTarget,
  setDragTarget,
  csvText,
  fileName,
  rowCount = 0,
  rowLabel = 'baris',
  status = 'completed',
  onDrop,
  onFileInput,
  onUpload,
  onRemove,
  onRetry,
}: {
  label: string;
  description: string;
  dragTargetKey: string;
  activeDragTarget: string | null;
  setDragTarget: (target: any) => void;
  csvText?: string;
  fileName?: string;
  rowCount?: number;
  rowLabel?: string;
  status?: 'uploading' | 'completed' | 'error';
  onDrop: any;
  onFileInput: any;
  onUpload: any;
  onRemove?: () => void;
  onRetry?: () => void;
}) {
  const isDragging = activeDragTarget === dragTargetKey;

  return (
    <div className="flex w-full flex-col gap-2.5">
      <span className="text-sm font-semibold text-secondary-400">{label}</span>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragTarget(dragTargetKey);
        }}
        onDragLeave={() => {
          if (activeDragTarget === dragTargetKey) {
            setDragTarget(null);
          }
        }}
        onDrop={(e) => onDrop(e, dragTargetKey, onUpload)}
        className={`group flex h-[185px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
          isDragging
            ? 'border-secondary-400 bg-secondary-400/5'
            : 'border-neutral-400 bg-neutral-50 hover:border-secondary-400 hover:bg-secondary-400/5'
        }`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-300 bg-neutral-50 text-secondary-400 shadow-sm transition-colors group-hover:border-secondary-400/40 group-hover:text-secondary-400">
          <Upload className="h-4 w-4" strokeWidth={2} />
        </div>

        <span className="text-sm font-semibold text-secondary-400">
          {csvText ? 'Ganti berkas CSV' : 'Tarik atau pilih berkas CSV'}
        </span>

        <span className="max-w-[240px] text-xs leading-relaxed text-neutral-400">
          {description}
        </span>

        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => onFileInput(e, onUpload)}
          className="hidden"
        />
      </label>

      <div className="min-h-[58px]">
        {fileName && (
          <div
            className={`flex items-center justify-between gap-3 rounded-lg border bg-neutral-50 px-3 py-2.5 ${
              status === 'error'
                ? 'border-semantic-danger'
                : 'border-neutral-300'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-secondary-400">
                <FileSpreadsheet className="h-4 w-4" strokeWidth={2} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-secondary-400">
                  {fileName}
                </p>

                <div className="mt-0.5 flex items-center gap-1.5 overflow-hidden text-[11px] text-neutral-400">
                  <span className="truncate">
                    {rowCount} {rowLabel}
                  </span>
                  <span className="shrink-0">•</span>

                  {status === 'completed' && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-semantic-success">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                      Selesai
                    </span>
                  )}

                  {status === 'uploading' && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-secondary-400">
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        strokeWidth={2}
                      />
                      Mengunggah
                    </span>
                  )}

                  {status === 'error' && (
                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-semantic-danger">
                      <AlertCircle className="h-3.5 w-3.5" strokeWidth={2} />
                      Gagal
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="shrink-0">
              {status === 'completed' && onRemove && (
                <button
                  type="button"
                  onClick={onRemove}
                  aria-label="Hapus berkas"
                  className="rounded-lg p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-semantic-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2} />
                </button>
              )}

              {status === 'uploading' && onRemove && (
                <button
                  type="button"
                  onClick={onRemove}
                  aria-label="Batalkan unggahan"
                  className="rounded-lg p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-secondary-400"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              )}

              {status === 'error' && onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  aria-label="Coba lagi"
                  className="rounded-lg p-1 text-secondary-400 transition-colors hover:bg-neutral-100"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}