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
      className="flex min-h-[88px] flex-col justify-between gap-4 rounded-lg border border-primary-500 bg-gradient-to-r from-primary-100 to-primary-300 px-3 py-2 sm:flex-row sm:items-center sm:px-5"
    >
      <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <img
            src={mascotSrc}
            alt=""
            aria-hidden="true"
            className="h-[76px] w-[76px] shrink-0 object-contain"
          />
          <div>
            <h2 className="text-lg font-bold leading-tight text-secondary-400 sm:text-xl">
              Hasil Pemindaian Selesai!
            </h2>
            <p className="mt-1 text-xs text-secondary-400/80 sm:text-sm">
              Sistem Menemukan{' '}
              <strong className="font-bold text-secondary-400">
                {totalAnomalies}
              </strong>{' '}
              pesanan berselisih dari{' '}
              <strong className="font-bold text-secondary-400">
                {totalOrdersScanned}
              </strong>{' '}
              Data
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 px-1 pb-1 sm:px-2 sm:pb-0">
          <div>
            <p className="text-[11px] font-medium text-secondary-400/80">
              Total Klaim Diajukan
            </p>
            <p className="mt-0.5 font-sans text-lg font-bold tabular-nums text-secondary-400 sm:text-xl">
              {totalClaimFormatted}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="h-8 w-px shrink-0 bg-primary-500"
          />

          <div>
            <p className="font-sans text-lg font-bold tabular-nums text-secondary-400 sm:text-xl">
              {criticalSlaCount}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-secondary-400/80">
              Batas Klaim Mendesak
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}