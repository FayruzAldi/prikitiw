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
    <div className="flex items-center gap-3 rounded-lg border border-neutral-300 bg-neutral-50 p-3.5 shadow-2xs">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-semantic-warning"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-neutral-400">
          {label}
        </p>
        <p className="mt-0.5 font-sans text-sm font-bold tabular-nums text-secondary-400 sm:text-base">
          {valueFormatted}
        </p>
      </div>
    </div>
  );
}