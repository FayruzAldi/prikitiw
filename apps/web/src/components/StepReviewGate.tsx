'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeft, Info, Search, X } from 'lucide-react';
import type { AgentRun, RekonAnomaly } from '@prikitiw/agent-core';
import { getAnomalyMeta } from '@/lib/anomalyMeta';
import ScanResultBanner from './ScanResultBanner';
import SummaryCard from './ui/SummaryCard';
import StickyBar from './ui/StickyBar';
import Button from './ui/Button';
import { TableBody, TableContainer, TableHead, TableRow } from './ui/Table';
import Badge, { type BadgeVariant } from './ui/Badge';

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

const URGENCY_VARIANT: Record<string, BadgeVariant> = {
  CRITICAL: 'danger',
  HIGH: 'warning',
  MEDIUM: 'neutral',
  EXPIRED: 'neutral',
};

const TYPE_BADGE_VARIANT: Record<string, BadgeVariant> = {
  RETURN_PHYSICAL_CHECK: 'warning',
  SHIPPING_OVERCHARGE: 'danger',
  UNSETTLED_COMPLETED_ORDER: 'neutral',
  UNEXPECTED_FEE_DEDUCTION: 'success',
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
          <h1 className="text-xl font-bold tracking-tight text-secondary-400 sm:text-2xl">
            Periksa Temuan &amp; Konfirmasi Fisik
          </h1>
          <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
            {storeName} • Periode {auditPeriod} • Pemeriksa: {actorName}
          </p>
        </div>

        <Button type="button" size="sm" onClick={onBackToUpload}>
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          <span>Ganti File CSV</span>
        </Button>
      </div>

      <ScanResultBanner
        totalAnomalies={summary?.summary?.totalAnomalies ?? proposedCases.length}
        totalOrdersScanned={summary?.summary?.totalOrdersScanned ?? 0}
        totalClaimFormatted={formatRupiah(approvedTotalPreview)}
        criticalSlaCount={summary?.summary?.criticalSlaCount ?? 0}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {categoryShares.map((seg) => (
          <SummaryCard
            key={seg.type}
            label={seg.shortLabel}
            valueFormatted={formatRupiah(seg.amount)}
            icon={seg.Icon}
          />
        ))}
      </div>

      <div className="space-y-3 pt-1">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setFilterType('ALL')}
              className={`inline-flex cursor-pointer items-center gap-1.5 text-xs transition ${
                filterType === 'ALL'
                  ? 'font-semibold text-secondary-400'
                  : 'font-medium text-neutral-400 hover:text-secondary-400'
              }`}
            >
              <span>Semua</span>
              <span
                className={`rounded-lg px-1.5 py-0.5 font-sans tabular-nums text-[10px] font-semibold ${
                  filterType === 'ALL'
                    ? 'bg-primary-100 text-secondary-400'
                    : 'bg-neutral-100 text-neutral-400'
                }`}
              >
                {proposedCases.length}
              </span>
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
                  className={`inline-flex cursor-pointer items-center gap-1.5 text-xs transition ${
                    active
                      ? 'font-semibold text-secondary-400'
                      : 'font-medium text-neutral-400 hover:text-secondary-400'
                  }`}
                >
                  <span>{meta.shortLabel}</span>
                  <span
                    className={`rounded-lg px-1.5 py-0.5 font-sans tabular-nums text-[10px] font-semibold ${
                      active
                        ? 'bg-primary-100 text-secondary-400'
                        : 'bg-neutral-100 text-neutral-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari..."
              aria-label="Cari nomor pesanan atau resi"
              className="min-h-[38px] w-full rounded-lg border border-neutral-300 bg-neutral-50 py-1.5 pr-8 pl-8 text-xs text-secondary-400 placeholder:text-neutral-400 focus:border-secondary-400 focus:outline-none focus:ring-1 focus:ring-secondary-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-secondary-400 transition hover:opacity-80"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>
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
              className={`rounded-lg border border-primary-500 p-4 ${
                isExcluded
                  ? 'bg-neutral-100 opacity-60'
                  : isReturn
                    ? 'bg-primary-100/60'
                    : 'bg-neutral-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-sans tabular-nums">
                  <div className="text-xs font-semibold text-secondary-400">{item.orderId}</div>
                  <div className="text-[11px] text-neutral-400">
                    {item.trackingNumber || '-'} • {item.courier || '-'}
                  </div>
                </div>
                <Badge
                  variant={URGENCY_VARIANT[item.urgency] ?? 'neutral'}
                  className="shrink-0 font-sans tabular-nums"
                >
                  {item.slaDaysRemaining} Hari Lagi
                </Badge>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${meta.pillClass}`}
                >
                  <meta.Icon className="h-3.5 w-3.5" />
                  <span>{meta.shortLabel}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-neutral-400">Rp</span>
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
                    className="min-h-[38px] w-28 rounded-lg border border-neutral-300 bg-neutral-50 px-2.5 py-1 text-right font-sans tabular-nums text-secondary-400 disabled:bg-neutral-100"
                  />
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-neutral-400">{item.evidence}</p>

              {isReturn && (
                <input
                  type="text"
                  placeholder="Catatan cek rak gudang"
                  value={physicalNotes[item.orderId] ?? ''}
                  onChange={(e) =>
                    setPhysicalNotes((prev) => ({
                      ...prev,
                      [item.orderId]: e.target.value,
                    }))
                  }
                  className="mt-2.5 min-h-[38px] w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-xs text-secondary-400 placeholder:text-neutral-400"
                />
              )}

              <label className="mt-3 flex min-h-[40px] cursor-pointer items-center gap-2 border-t border-neutral-100 pt-2.5 text-xs font-medium text-secondary-400">
                <input
                  type="checkbox"
                  checked={isExcluded}
                  onChange={(e) =>
                    setExcludedIds((prev) => ({ ...prev, [item.orderId]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-neutral-400 accent-secondary-400"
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

      <TableContainer className="hidden md:block">
        <TableHead>
          <tr>
            <th className="whitespace-nowrap px-4 py-3.5">
              <div className="inline-flex items-center gap-1.5">
                <span>Status Gudang</span>
                {hasReturnCases && (
                  <div className="group relative inline-flex">
                    <button
                      type="button"
                      aria-label="Info cek fisik retur"
                      className="cursor-help text-neutral-400 transition hover:text-secondary-400 focus:outline-none"
                    >
                      <Info className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
                    <div
                      role="tooltip"
                      className="pointer-events-none invisible absolute top-full left-0 z-30 mt-2 w-64 whitespace-normal rounded-lg bg-secondary-400 p-3 text-left text-[11px] font-normal leading-relaxed text-neutral-50 opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
                    >
                      <strong className="font-semibold text-primary-500">
                        Perlu Cek Rak Gudang:
                      </strong>{' '}
                      Paket retur yang tercatat sudah terkirim balik. Centang{' '}
                      <em>Barang Ada</em> jika fisiknya sudah ditemukan di gudang agar tidak
                      ikut diklaim.
                    </div>
                  </div>
                )}
              </div>
            </th>
            <th className="whitespace-nowrap px-4 py-3.5">Pesanan &amp; Kurir</th>
            <th className="whitespace-nowrap px-4 py-3.5">Jenis Selisih</th>
            <th className="whitespace-nowrap px-4 py-3.5">Batas Klaim</th>
            <th className="whitespace-nowrap px-4 py-3.5">Nominal Klaim (Rp)</th>
            <th className="px-4 py-3.5">Rincian &amp; Catatan</th>
          </tr>
        </TableHead>
        <TableBody>
          {filteredCases.map((item) => {
            const isExcluded = Boolean(excludedIds[item.orderId]);
            const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
            const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';
            const meta = getAnomalyMeta(item.type);

            return (
              <TableRow
                key={`${item.orderId}-${item.type}`}
                className={
                  isExcluded ? 'bg-neutral-100 opacity-50' : 'hover:bg-neutral-100/60'
                }
              >
                <td className="whitespace-nowrap px-4 py-3.5 align-top">
                  <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isExcluded}
                      onChange={(e) =>
                        setExcludedIds((prev) => ({ ...prev, [item.orderId]: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-neutral-400 accent-secondary-400"
                    />
                    <span className="font-medium text-secondary-400">
                      {isReturn ? 'Barang Ada' : 'Kecualikan'}
                    </span>
                  </label>
                </td>
                <td className="px-4 py-3.5 align-top">
                  <div className="mt-0.5 font-sans leading-snug">
                    <div className="text-xs font-semibold tabular-nums text-secondary-400">
                      {item.orderId}
                    </div>
                    <div className="mt-0.5 text-[11px] tabular-nums text-neutral-400">
                      {item.trackingNumber || '-'} • {item.courier || '-'}
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5 align-top">
                  <Badge variant={TYPE_BADGE_VARIANT[item.type] ?? 'neutral'}>
                    {meta.shortLabel}
                  </Badge>
                </td>

                <td className="px-4 py-3.5 align-top">
                  <Badge
                    variant={URGENCY_VARIANT[item.urgency] ?? 'neutral'}
                    className="font-sans tabular-nums"
                  >
                    {item.slaDaysRemaining} Hari Lagi
                  </Badge>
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
                    className="min-h-[36px] w-28 rounded-lg border border-neutral-300 bg-neutral-50 px-2.5 py-1 font-sans tabular-nums text-xs text-secondary-400 disabled:bg-neutral-100"
                  />
                </td>

                <td className="max-w-xs px-4 py-3.5 align-top">
                  <p className="leading-relaxed text-neutral-400">{item.evidence}</p>
                  {isReturn && (
                    <input
                      type="text"
                      placeholder="Catatan cek rak gudang"
                      value={physicalNotes[item.orderId] ?? ''}
                      onChange={(e) =>
                        setPhysicalNotes((prev) => ({
                          ...prev,
                          [item.orderId]: e.target.value,
                        }))
                      }
                      className="mt-2 min-h-[34px] w-full rounded-lg border border-neutral-300 bg-neutral-50 px-2.5 py-1 text-xs text-secondary-400 placeholder:text-neutral-400"
                    />
                  )}
                </td>
              </TableRow>
            );
          })}
        </TableBody>
      </TableContainer>

      <StickyBar
        selectedCount={approvedCases.length}
        totalFormatted={formatRupiah(approvedTotalPreview)}
        note={approvalNote}
        isLoading={isLoading}
        onNoteChange={setApprovalNote}
        onReject={() =>
          onSubmitDecision({
            decision: 'REJECT',
            excludedOrderIds: [],
            editedAmounts: {},
            physicalVerificationNotes: {},
            approvalNote,
          })
        }
        onApprove={() =>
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
      />
    </div>
  );
}