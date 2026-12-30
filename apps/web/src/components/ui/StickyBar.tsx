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
        <div className="sticky bottom-[66px] z-20 rounded-lg border border-[#F2DC88] bg-[#FFF8DB] p-3.5 text-ink-primary shadow-md lg:bottom-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
                    <div className="shrink-0 text-xs text-ink-primary/80">
                        <strong className="font-bold text-ink-primary">
                            {selectedCount} Pesanan
                        </strong>{' '}
                        dipilih •{' '}
                        <span className="font-mono font-bold text-ink-primary">
                            {totalFormatted}
                        </span>
                    </div>
                    <input
                        type="text"
                        aria-label="Catatan pemeriksa"
                        placeholder="Catatan pemeriksa (opsional, masuk ke Surat Banding PDF)"
                        value={note}
                        onChange={(e) => onNoteChange(e.target.value)}
                        className="min-h-[40px] w-full rounded-xl border border-[#E5DEC9] bg-white px-3 py-1.5 text-xs text-ink-primary placeholder:text-neutral-400 focus:border-[#D9A300] focus:outline-none"
                    />
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
                    <button
                        type="button"
                        disabled={isLoading}
                        onClick={onReject}
                        className="min-h-[40px] cursor-pointer rounded-xl border border-[#E2DACD] bg-white px-4 py-2 text-xs font-semibold text-ink-primary transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Batalkan
                    </button>
                    <Button
                        type="button"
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