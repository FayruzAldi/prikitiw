'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import Button from './Button';

interface StickyBarProps {
  selectedCount: number;
  totalFormatted: string;
  note: string;
  isLoading: boolean;
  onNoteChange: (value: string) => void;
  onReject: () => void;
  onApprove: () => void;
}

export default function StickyBar({
  selectedCount,
  totalFormatted,
  note,
  isLoading,
  onNoteChange,
  onReject,
  onApprove,
}: StickyBarProps) {
  const isApproveDisabled = isLoading || selectedCount === 0;

  return (
    <div className="sticky bottom-[66px] z-20 rounded-lg border border-primary-400 bg-primary-100 p-3.5 text-secondary-400 shadow-md lg:bottom-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="shrink-0 text-xs text-secondary-400/80">
            <strong className="font-bold text-secondary-400">
              {selectedCount} Pesanan
            </strong>{' '}
            dipilih •{' '}
            <span className="font-sans font-bold tabular-nums text-secondary-400">
              {totalFormatted}
            </span>
          </div>
          <input
            type="text"
            aria-label="Catatan pemeriksa"
            placeholder="Catatan pemeriksa (opsional, masuk ke Surat Banding PDF)"
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            className="min-h-[40px] w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-xs text-secondary-400 placeholder:text-neutral-400 focus:border-secondary-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={onReject}
          >
            Batalkan
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isApproveDisabled}
            onClick={onApprove}
          >
            <span>{isLoading ? 'Memproses...' : 'Setujui & Buat PDF'}</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
          </Button>
        </div>
      </div>
    </div>
  );
}