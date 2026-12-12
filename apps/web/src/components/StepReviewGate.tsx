'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Search } from 'lucide-react';
import type { AgentRun, RekonAnomaly } from '@prikitiw/agent-core';
import { getAnomalyMeta } from '@/lib/anomalyMeta';
import { ReturnBoxCheckIcon } from './icons/RekonIcons';

interface StepReviewGateProps {
  run: AgentRun;
  actorName: string;
  isLoading: boolean;
  onBackToUpload: () => void;
  onSubmitDecision: (payload: {
    decision: 'APPROVE' | 'REJECT';
    excludedOrderIds: string[];
    editedAmounts: Record<string, number>;
    physicalVerificationNotes: Record<string, string>;
    approvalNote: string;
  }) => Promise<void>;
}

const URGENCY_CLASS: Record<string, string> = {
  CRITICAL: 'border border-[#F1C4B4] bg-[#FCEEE9] text-[#A83609]',
  HIGH: 'border border-[#E7C98F] bg-[#FAF0DC] text-[#855209]',
  MEDIUM: 'border border-[#DDD5C7] bg-[#ECE7DD] text-[#1F1A17]',
  EXPIRED: 'border border-zinc-300 bg-zinc-200 text-zinc-700',
};

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function StepReviewGate({
  run,
  actorName,
  isLoading,
  onBackToUpload,
  onSubmitDecision,
}: StepReviewGateProps) {
  const [excludedIds, setExcludedIds] = useState<Record<string, boolean>>({});
  const [editedAmounts, setEditedAmounts] = useState<Record<string, number>>({});
  const [physicalNotes, setPhysicalNotes] = useState<Record<string, string>>({});
  const [approvalNote, setApprovalNote] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const reconcileStep = run.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
  const summary = reconcileStep?.output as {
    summary?: {
      totalOrdersScanned: number;
      totalAnomalies: number;
      totalPotentialLossRp: number;
      criticalSlaCount: number;
    };
    flaggedCouriers?: Array<{ courier: string; anomalyCount: number }>;
  } | null;

  const proposedCases = useMemo(() => {
    const raw = run.pendingApproval?.proposedArgs?.cases;
    if (Array.isArray(raw)) return raw as RekonAnomaly[];
    const pkgStep = run.steps.find((s) => s.toolName === 'generate_dispute_package');
    const fallbackCases = pkgStep?.output?.cases;
    return Array.isArray(fallbackCases) ? (fallbackCases as RekonAnomaly[]) : [];
  }, [run]);

  const countsByType = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of proposedCases) {
      counts[item.type] = (counts[item.type] ?? 0) + 1;
    }
    return counts;
  }, [proposedCases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return proposedCases.filter((item) => {
      if (filterType !== 'ALL' && item.type !== filterType) return false;
      if (!q) return true;
      return (
        item.orderId.toLowerCase().includes(q) ||
        (item.trackingNumber ?? '').toLowerCase().includes(q) ||
        (item.courier ?? '').toLowerCase().includes(q)
      );
    });
  }, [proposedCases, filterType, searchQuery]);

  const approvedCases = useMemo(
    () => proposedCases.filter((item) => !excludedIds[item.orderId]),
    [proposedCases, excludedIds]
  );

  const excludedCount = proposedCases.length - approvedCases.length;

  const approvedTotalPreview = useMemo(() => {
    return approvedCases.reduce((sum, item) => {
      const val = editedAmounts[item.orderId] ?? item.claimAmount;
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [approvedCases, editedAmounts]);

  const categoryShares = useMemo(() => {
    const types = [
      'RETURN_PHYSICAL_CHECK',
      'SHIPPING_OVERCHARGE',
      'UNSETTLED_COMPLETED_ORDER',
      'UNEXPECTED_FEE_DEDUCTION',
    ];
    const totals: Record<string, number> = {};
    for (const t of types) totals[t] = 0;

    for (const item of approvedCases) {
      const val = editedAmounts[item.orderId] ?? item.claimAmount;
      totals[item.type] = (totals[item.type] ?? 0) + (Number.isFinite(val) ? val : 0);
    }
    return types.map((type) => ({
      ...getAnomalyMeta(type),
      amount: totals[type] ?? 0,
    }));
  }, [approvedCases, editedAmounts]);

  const hasReturnCases = proposedCases.some((c) => c.type === 'RETURN_PHYSICAL_CHECK');
  const storeName = String(run.context?.storeName ?? 'Toko Anda');
  const auditPeriod = String(run.context?.auditPeriod ?? '-');

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1F1A17] sm:text-2xl">
            Periksa Temuan &amp; Konfirmasi Fisik
          </h1>
          <p className="mt-1 text-xs text-[#635B54] sm:text-sm">
            {storeName} • Periode {auditPeriod} • Pemeriksa: {actorName}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToUpload}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1F1A17] shadow-2xs hover:bg-[#FAF7F1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Ganti File CSV</span>
        </button>
      </div>

      {/* 4 Elevated KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rk-card rounded-2xl border-t-2 border-t-[#C2410C] bg-[#FFFDF9] p-4">
          <div className="text-[11px] font-medium text-[#635B54] sm:text-xs">
            Total Klaim Diajukan
          </div>
          <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#C2410C] sm:text-2xl">
            {formatRupiah(approvedTotalPreview)}
          </div>
          <div className="mt-1 text-[11px] text-[#635B54]">
            {approvedCases.length} dari {proposedCases.length} temuan dipilih
          </div>
        </div>

        <div className="rk-card rounded-2xl p-4">
          <div className="text-[11px] font-medium text-[#635B54] sm:text-xs">Pesanan Dipindai</div>
          <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1F1A17] sm:text-2xl">
            {summary?.summary?.totalOrdersScanned ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-[#635B54]">
            {summary?.summary?.totalAnomalies ?? proposedCases.length} pesanan berselisih
          </div>
        </div>

        <div className="rk-card rounded-2xl p-4">
          <div className="text-[11px] font-medium text-[#635B54] sm:text-xs">
            Batas Klaim Mendesak
          </div>
          <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#1F1A17] sm:text-2xl">
            {summary?.summary?.criticalSlaCount ?? 0} kasus
          </div>
          <div className="mt-1 text-[11px] text-[#635B54]">Sisa waktu &le; 3 hari</div>
        </div>

        <div className="rk-card rounded-2xl p-4">
          <div className="text-[11px] font-medium text-[#635B54] sm:text-xs">
            Kurir Perlu Perhatian
          </div>
          <div className="mt-1 truncate text-base font-bold text-[#1F1A17] sm:text-lg">
            {summary?.flaggedCouriers?.[0] ? summary.flaggedCouriers[0].courier : 'Normal'}
          </div>
          <div className="mt-1 text-[11px] text-[#635B54]">
            {summary?.flaggedCouriers?.[0]
              ? `${summary.flaggedCouriers[0].anomalyCount} pesanan selisih`
              : 'Tidak ada pola berulang'}
          </div>
        </div>
      </div>

      {/* Category Breakdown Bar Card */}
      {approvedTotalPreview > 0 && (
        <div className="rk-card rounded-2xl p-4">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#ECE7DD]">
            {categoryShares.map((seg) => {
              const pct = (seg.amount / approvedTotalPreview) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={seg.type}
                  style={{ width: `${pct}%`, backgroundColor: seg.barColor }}
                  title={`${seg.label}: ${formatRupiah(seg.amount)}`}
                />
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#635B54]">
            {categoryShares.map((seg) =>
              seg.amount > 0 ? (
                <span key={seg.type} className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded-md"
                    style={{ backgroundColor: `${seg.barColor}18`, color: seg.barColor }}
                  >
                    <seg.Icon className="h-3 w-3" />
                  </span>
                  <span>{seg.shortLabel}:</span>
                  <strong className="font-mono tabular-nums text-[#1F1A17]">
                    {formatRupiah(seg.amount)}
                  </strong>
                </span>
              ) : null
            )}
          </div>
        </div>
      )}

      {/* Warehouse Physical Check Guidance */}
      {hasReturnCases && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#E7C98F] bg-[#FAF0DC]/80 px-4 py-3.5 text-xs leading-relaxed text-[#1F1A17]">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#855209] shadow-2xs">
            <ReturnBoxCheckIcon className="h-4 w-4" />
          </span>
          <div>
            <strong>Perlu Cek Rak Gudang:</strong> Baris berwarna kuning muda adalah paket retur yang tercatat sudah terkirim balik. Centang kolom <em>Barang Ada</em> jika fisiknya sudah Anda temukan di gudang agar tidak ikut diklaim.
          </div>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterType('ALL')}
            className={`min-h-[36px] cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              filterType === 'ALL'
                ? 'bg-[#1F1A17] text-white shadow-2xs'
                : 'border border-[#E2DACD] bg-white text-[#635B54] hover:text-[#1F1A17]'
            }`}
          >
            Semua ({proposedCases.length})
          </button>

          {[
            'RETURN_PHYSICAL_CHECK',
            'SHIPPING_OVERCHARGE',
            'UNSETTLED_COMPLETED_ORDER',
            'UNEXPECTED_FEE_DEDUCTION',
          ].map((typeKey) => {
            const meta = getAnomalyMeta(typeKey);
            const count = countsByType[typeKey] ?? 0;
            if (count === 0) return null;
            const active = filterType === typeKey;
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => setFilterType(typeKey)}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#1F1A17] text-white shadow-2xs'
                    : 'border border-[#E2DACD] bg-white text-[#635B54] hover:text-[#1F1A17]'
                }`}
              >
                <meta.Icon className="h-3.5 w-3.5" />
                <span>
                  {meta.shortLabel} ({count})
                </span>
              </button>
            );
          })}

          {excludedCount > 0 && (
            <button
              type="button"
              onClick={() => setExcludedIds({})}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-[#DDD5C7] bg-[#FAF7F1] px-2.5 py-1.5 text-xs font-medium text-[#C2410C] hover:bg-white"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
              <span>Reset ({excludedCount})</span>
            </button>
          )}
        </div>

        <div className="relative w-full lg:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#635B54]"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor pesanan atau resi..."
            aria-label="Cari nomor pesanan atau resi"
            className="min-h-[40px] w-full rounded-xl border border-[#E2DACD] bg-white py-1.5 pr-3 pl-8 text-xs text-[#1F1A17] shadow-2xs"
          />
        </div>
      </div>

      {/* Mobile List View (< md) */}
      <div className="space-y-3 md:hidden">
        {filteredCases.map((item) => {
          const isExcluded = Boolean(excludedIds[item.orderId]);
          const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
          const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';
          const meta = getAnomalyMeta(item.type);

          return (
            <div
              key={`mob-${item.orderId}-${item.type}`}
              className={`rounded-2xl border border-[#E2DACD] p-4 shadow-2xs ${
                isExcluded
                  ? 'bg-zinc-100/70 opacity-60'
                  : isReturn
                    ? 'bg-[#FFFDF6]'
                    : 'bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-mono">
                  <div className="text-xs font-semibold text-[#1F1A17]">{item.orderId}</div>
                  <div className="text-[11px] text-[#635B54]">
                    {item.trackingNumber || '-'} • {item.courier || '-'}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    URGENCY_CLASS[item.urgency] ?? URGENCY_CLASS.MEDIUM
                  }`}
                >
                  {item.slaDaysRemaining} hari lagi
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${meta.pillClass}`}
                >
                  <meta.Icon className="h-3.5 w-3.5" />
                  <span>{meta.shortLabel}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-[#635B54]">Rp</span>
                  <input
                    type="number"
                    aria-label={`Nominal klaim ${item.orderId}`}
                    disabled={isExcluded}
                    value={currentAmount}
                    onChange={(e) =>
                      setEditedAmounts((prev) => ({
                        ...prev,
                        [item.orderId]: Math.max(0, Number(e.target.value)),
                      }))
                    }
                    className="min-h-[38px] w-28 rounded-lg border border-[#E2DACD] bg-white px-2.5 py-1 text-right font-mono text-xs tabular-nums disabled:bg-zinc-100"
                  />
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#635B54]">{item.evidence}</p>

              {isReturn && (
                <input
                  type="text"
                  placeholder="Catatan cek rak gudang (mis. Rak B2 kosong)"
                  value={physicalNotes[item.orderId] ?? ''}
                  onChange={(e) =>
                    setPhysicalNotes((prev) => ({
                      ...prev,
                      [item.orderId]: e.target.value,
                    }))
                  }
                  className="mt-2.5 min-h-[38px] w-full rounded-lg border border-[#E2DACD] bg-white px-3 py-1.5 text-xs text-[#1F1A17]"
                />
              )}

              <label className="mt-3 flex min-h-[40px] cursor-pointer items-center gap-2 border-t border-[#ECE5D8] pt-2.5 text-xs font-medium text-[#1F1A17]">
                <input
                  type="checkbox"
                  checked={isExcluded}
                  onChange={(e) =>
                    setExcludedIds((prev) => ({ ...prev, [item.orderId]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-[#635B54] accent-[#1F1A17]"
                />
                <span>
                  {isReturn
                    ? 'Barang fisik sudah ada di gudang (kecualikan)'
                    : 'Kecualikan pesanan ini dari klaim'}
                </span>
              </label>
            </div>
          );
        })}
      </div>

      {/* Desktop Full-Width Accounting Table (md+) */}
      <div className="rk-card hidden overflow-x-auto rounded-2xl md:block">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2DACD] bg-[#FAF7F1] text-[11px] font-semibold text-[#635B54]">
              <th className="px-4 py-3.5">Status Gudang</th>
              <th className="px-4 py-3.5">Pesanan &amp; Kurir</th>
              <th className="px-4 py-3.5">Jenis Selisih</th>
              <th className="px-4 py-3.5">Batas Klaim</th>
              <th className="px-4 py-3.5">Nominal Klaim (Rp)</th>
              <th className="px-4 py-3.5">Rincian &amp; Catatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE5D8] bg-white">
            {filteredCases.map((item) => {
              const isExcluded = Boolean(excludedIds[item.orderId]);
              const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
              const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';
              const meta = getAnomalyMeta(item.type);

              return (
                <tr
                  key={`${item.orderId}-${item.type}`}
                  className={
                    isExcluded
                      ? 'bg-zinc-50 opacity-50'
                      : isReturn
                        ? 'bg-[#FFFBF0]'
                        : 'hover:bg-[#FAF7F1]/70'
                  }
                >
                  <td className="px-4 py-3.5 align-top">
                    <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isExcluded}
                        onChange={(e) =>
                          setExcludedIds((prev) => ({ ...prev, [item.orderId]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-[#635B54] accent-[#1F1A17]"
                      />
                      <span className="font-medium text-[#1F1A17]">
                        {isReturn ? 'Barang Ada' : 'Kecualikan'}
                      </span>
                    </label>
                  </td>

                  <td className="px-4 py-3.5 align-top font-mono">
                    <div className="font-semibold text-[#1F1A17]">{item.orderId}</div>
                    <div className="mt-0.5 text-[11px] text-[#635B54]">
                      {item.trackingNumber || '-'} • {item.courier || '-'}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${meta.pillClass}`}
                    >
                      <meta.Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{meta.shortLabel}</span>
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top font-mono">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        URGENCY_CLASS[item.urgency] ?? URGENCY_CLASS.MEDIUM
                      }`}
                    >
                      {item.slaDaysRemaining} hari lagi
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <input
                      type="number"
                      aria-label={`Nominal klaim ${item.orderId}`}
                      disabled={isExcluded}
                      value={currentAmount}
                      onChange={(e) =>
                        setEditedAmounts((prev) => ({
                          ...prev,
                          [item.orderId]: Math.max(0, Number(e.target.value)),
                        }))
                      }
                      className="min-h-[36px] w-28 rounded-lg border border-[#E2DACD] bg-white px-2.5 py-1 font-mono text-xs tabular-nums disabled:bg-zinc-100"
                    />
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <p className="max-w-md leading-relaxed text-[#635B54]">{item.evidence}</p>
                    {isReturn && (
                      <input
                        type="text"
                        placeholder="Catatan cek rak gudang (mis. Rak B2 sudah dicek, kosong)"
                        value={physicalNotes[item.orderId] ?? ''}
                        onChange={(e) =>
                          setPhysicalNotes((prev) => ({
                            ...prev,
                            [item.orderId]: e.target.value,
                          }))
                        }
                        className="mt-2 min-h-[34px] w-full rounded-lg border border-[#E2DACD] bg-white px-2.5 py-1 text-xs text-[#1F1A17]"
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Sticky Espresso Confirmation Dock */}
      <div className="sticky bottom-[66px] z-20 rounded-2xl border border-[#342C27] bg-[#1F1A17] p-4 text-white shadow-lg lg:bottom-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="shrink-0 text-xs text-[#E5DDD1]">
              <strong className="text-white">{approvedCases.length} pesanan</strong> dipilih •{' '}
              <span className="font-mono font-bold text-[#FBBF24]">
                {formatRupiah(approvedTotalPreview)}
              </span>
            </div>
            <input
              type="text"
              aria-label="Catatan pemeriksa"
              placeholder="Catatan pemeriksa (opsional, masuk ke Surat Banding PDF)..."
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-[#3E352F] bg-[#2B2420] px-3 py-1.5 text-xs text-white placeholder:text-[#A39A91]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                onSubmitDecision({
                  decision: 'REJECT',
                  excludedOrderIds: [],
                  editedAmounts: {},
                  physicalVerificationNotes: {},
                  approvalNote,
                })
              }
              className="min-h-[42px] cursor-pointer rounded-xl border border-[#493F39] bg-transparent px-3 py-2 text-xs font-semibold text-[#E5DDD1] transition hover:border-white hover:text-white disabled:opacity-50 sm:px-4"
            >
              Batalkan
            </button>

            <button
              type="button"
              disabled={isLoading || approvedCases.length === 0}
              onClick={() =>
                onSubmitDecision({
                  decision: 'APPROVE',
                  excludedOrderIds: Object.entries(excludedIds)
                    .filter(([, checked]) => checked)
                    .map(([id]) => id),
                  editedAmounts,
                  physicalVerificationNotes: physicalNotes,
                  approvalNote,
                })
              }
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#9A3412] disabled:cursor-not-allowed disabled:opacity-45 sm:px-5"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{isLoading ? 'Memproses...' : 'Setujui & Buat PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
