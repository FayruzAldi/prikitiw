'use client';

import React from 'react';

interface SummaryCardProps {
  label: string;
  valueFormatted: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function SummaryCard({
  label,
  valueFormatted,
  icon: Icon,
}: SummaryCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[#ECE7DD] bg-white p-3.5 shadow-2xs">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF8DB] text-[#D9A300]"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-neutral-500">
          {label}
        </p>
        <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-ink-primary sm:text-base">
          {valueFormatted}
        </p>
      </div>
    </div>
  );
}