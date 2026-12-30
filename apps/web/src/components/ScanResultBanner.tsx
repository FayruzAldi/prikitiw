'use client';

import React from 'react';

interface ScanResultBannerProps {
  totalAnomalies: number;
  totalOrdersScanned: number;
  totalClaimFormatted: string;
  criticalSlaCount: number;
  mascotSrc?: string;
}

export default function ScanResultBanner({
  totalAnomalies,
  totalOrdersScanned,
  totalClaimFormatted,
  criticalSlaCount,
  mascotSrc = '/images/mascotWelcomeOpen.png',
}: ScanResultBannerProps) {
  return (
<section
      aria-label="Ringkasan hasil pemindaian"
      className="flex min-h-[127px] flex-col justify-between gap-4 rounded-lg border border-[#F5D24A] bg-gradient-to-r from-primary-100 to-primary-300 px-2 py-1 sm:flex-row sm:items-center sm:px-4"
    >
      <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <img
            src={mascotSrc}
            alt=""
            aria-hidden="true"
            className="h-[112px] w-[112px] shrink-0 object-contain"
          />
          <div>
            <h2 className="text-xl font-bold leading-tight text-ink-primary sm:text-2xl">
              Hasil Pemindaian Selesai!
            </h2>
            <p className="mt-1 text-xs text-ink-primary/80 sm:text-sm">
              Sistem Menemukan{' '}
              <strong className="font-bold text-ink-primary">{totalAnomalies}</strong>{' '}
              pesanan berselisih dari{' '}
              <strong className="font-bold text-ink-primary">{totalOrdersScanned}</strong>{' '}
              Data
            </p>
          </div>
        </div>

        <div className="flex items-center gap-8 px-2 pb-2 sm:px-4 sm:pb-0">
          <div>
            <p className="text-xs font-medium text-ink-primary/80">
              Total Klaim Diajukan
            </p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-ink-primary sm:text-2xl">
              {totalClaimFormatted}
            </p>
          </div>

          <div>
            <p className="font-mono text-xl font-bold tabular-nums text-ink-primary sm:text-2xl">
              {criticalSlaCount}
            </p>
            <p className="mt-0.5 text-xs font-medium text-ink-primary/80">
              Batas Klaim Mendesak
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}