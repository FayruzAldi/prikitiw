'use client';

import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';

interface RecoveryGaugeCardProps {
  totalPotentialLossRp: number;
  committedAmountRp: number;
  totalOrdersScanned: number;
  totalAnomalies: number;
  criticalSlaCount: number;
  runStatus: string | null;
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function RecoveryGaugeCard({
  totalPotentialLossRp,
  committedAmountRp,
  totalOrdersScanned,
  totalAnomalies,
  criticalSlaCount,
  runStatus,
}: RecoveryGaugeCardProps) {
  const headlineAmount = committedAmountRp > 0 ? committedAmountRp : totalPotentialLossRp;
  const recoveryRatio =
    totalPotentialLossRp > 0
      ? Math.min(1, Math.max(0.15, committedAmountRp > 0 ? committedAmountRp / totalPotentialLossRp : 0.68))
      : 0.25;

  // SVG semicircle arc length (radius = 86, circumference/2 = pi * 86 = 270.18)
  const arcLength = 270.18;
  const filledLength = Math.round(arcLength * recoveryRatio);

  return (
    <div className="gold-hero-card relative overflow-hidden p-6 text-[#221A15]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2A201A]/10 px-3 py-1 text-xs font-semibold text-[#221A15]">
            <Sparkles className="h-3.5 w-3.5 text-[#C4421A]" />
            {committedAmountRp > 0 ? 'Dana Resmi Dikomit' : 'Potensi Dana Diselamatkan'}
          </span>
          <div className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
            {formatRupiah(headlineAmount)}
          </div>
          <p className="mt-1 text-xs font-medium text-[#221A15]/80">
            {totalOrdersScanned > 0
              ? `${totalOrdersScanned} resi dipindai • ${totalAnomalies} anomali ditemukan`
              : 'Siap memindai 2 CSV Seller Center tanpa halusinasi angka'}
          </p>
        </div>

        <span className="rounded-full bg-[#2A201A] px-3 py-1 font-mono text-[11px] font-semibold text-[#FAF8F4]">
          {runStatus ?? 'SIAP AUDIT'}
        </span>
      </div>

      {/* Semicircle Arc Gauge (inspired by reference hero card) */}
      <div className="mt-4 flex flex-col items-center">
        <div className="relative flex w-full max-w-[270px] flex-col items-center">
          <svg
            viewBox="0 0 220 124"
            className="w-full overflow-visible"
            role="img"
            aria-label={`Gauge pemulihan dana ${formatRupiah(headlineAmount)} dengan ${criticalSlaCount} kasus SLA kritis`}
          >
            {/* Background track */}
            <path
              d="M 24 106 A 86 86 0 0 1 196 106"
              fill="none"
              stroke="rgba(250, 248, 244, 0.45)"
              strokeWidth="16"
              strokeLinecap="round"
            />
            {/* Active progress arc */}
            <path
              d="M 24 106 A 86 86 0 0 1 196 106"
              fill="none"
              stroke="#FAF8F4"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={`${filledLength} ${arcLength}`}
              className="transition-all duration-500"
            />
            {/* Milestone dots along arc */}
            <circle cx="24" cy="106" r="5" fill="#C4421A" stroke="#FAF8F4" strokeWidth="2" />
            <circle cx="52" cy="43" r="5" fill="#2B7A50" stroke="#FAF8F4" strokeWidth="2" />
            <circle cx="110" cy="20" r="6" fill="#0F766E" stroke="#FAF8F4" strokeWidth="2" />
            <circle cx="168" cy="43" r="5" fill="#2A201A" stroke="#FAF8F4" strokeWidth="2" />
            <circle cx="196" cy="106" r="5" fill="#FAF8F4" stroke="#2A201A" strokeWidth="2" />
          </svg>

          {/* Center Terracotta Shield */}
          <div className="-mt-14 flex flex-col items-center text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C4421A] text-white shadow-md">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="mt-1.5 font-mono text-xs font-bold text-[#221A15]">
              {criticalSlaCount > 0 ? `${criticalSlaCount} Kasus SLA Kritis` : 'Batas SLA 14 Hari'}
            </div>
            <div className="text-[11px] font-medium text-[#221A15]/75">
              4 Pilar Agen Terverifikasi
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
