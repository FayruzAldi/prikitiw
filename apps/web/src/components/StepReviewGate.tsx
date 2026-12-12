'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Search } from 'lucide-react';
import type { AgentRun, RekonAnomaly } from '@prikitiw/agent-core';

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

const TYPE_LABEL: Record<string, string> = {
  RETURN_PHYSICAL_CHECK: 'Cek Fisik Retur',
  SHIPPING_OVERCHARGE: 'Selisih Ongkir',
  UNSETTLED_COMPLETED_ORDER: 'Belum Cair',
  UNEXPECTED_FEE_DEDUCTION: 'Potongan Admin',
};

const URGENCY_CLASS: Record<string, string> = {
  CRITICAL: 'bg-[#FCEEE9] text-[#C2410C]',
  HIGH: 'bg-[#FAF0DC] text-[#9A6310]',
  MEDIUM: 'bg-[#ECE7DD] text-[#1F1A17]',
  EXPIRED: 'bg-zinc-200 text-zinc-700',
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
    const groups: Record<string, { label: string; amount: number; color: string }> = {
      RETURN_PHYSICAL_CHECK: { label: 'Retur Fisik', amount: 0, color: '#9A6310' },
      SHIPPING_OVERCHARGE: { label: 'Selisih Ongkir', amount: 0, color: '#C2410C' },
      UNSETTLED_COMPLETED_ORDER: { label: 'Belum Cair', amount: 0, color: '#1F1A17' },
      UNEXPECTED_FEE_DEDUCTION: { label: 'Potongan Admin', amount: 0, color: '#635B54' },
    };
    for (const item of approvedCases) {
      const val = editedAmounts[item.orderId] ?? item.claimAmount;
      if (groups[item.type]) {
        groups[item.type].amount += Number.isFinite(val) ? val : 0;
      }
    }
    return Object.entries(groups).map(([type, info]) => ({ type, ...info }));
  }, [approvedCases, editedAmounts]);

  const hasReturnCases = proposedCases.some((c) => c.type === 'RETURN_PHYSICAL_CHECK');
  const storeName = String(run.context?.storeName ?? 'Toko Anda');
  const auditPeriod = String(run.context?.auditPeriod ?? '-');

  return (
    <div className="space-y-6 pb-8">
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
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1A17] hover:bg-[#F4F1EA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Ganti File CSV</span>
        </button>
      </div>

      {/* Flat 4-Column Accounting Strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#E4DFD5] rounded-xl border border-[#E4DFD5] bg-[#F4F1EA]/50 sm:grid-cols-4 sm:divide-y-0">
        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] text-[#635B54] sm:text-xs">Total Klaim Diajukan</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#C2410C] sm:text-2xl">
            {formatRupiah(approvedTotalPreview)}
          </div>
          <div className="mt-0.5 text-[11px] text-[#635B54]">
            {approvedCases.length} dari {proposedCases.length} temuan
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] text-[#635B54] sm:text-xs">Pesanan Dipindai</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1F1A17] sm:text-2xl">
            {summary?.summary?.totalOrdersScanned ?? 0}
          </div>
          <div className="mt-0.5 text-[11px] text-[#635B54]">
            {summary?.summary?.totalAnomalies ?? proposedCases.length} berselisih
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] text-[#635B54] sm:text-xs">Batas Klaim Mendesak</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1F1A17] sm:text-2xl">
            {summary?.summary?.criticalSlaCount ?? 0} kasus
          </div>
          <div className="mt-0.5 text-[11px] text-[#635B54]">Sisa waktu &le; 3 hari</div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[11px] text-[#635B54] sm:text-xs">Kurir Bermasalah</div>
          <div className="mt-1 truncate text-base font-semibold text-[#1F1A17] sm:text-lg">
            {summary?.flaggedCouriers?.[0]
              ? summary.flaggedCouriers[0].courier
              : 'Normal'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#635B54]">
            {summary?.flaggedCouriers?.[0]
              ? `${summary.flaggedCouriers[0].anomalyCount} pesanan selisih`
              : 'Tidak ada pola berulang'}
          </div>
        </div>
      </div>

      {/* Horizontal Proportion Bar */}
      {approvedTotalPreview > 0 && (
        <div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#ECE7DD]">
            {categoryShares.map((seg) => {
              const pct = (seg.amount / approvedTotalPreview) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={seg.type}
                  style={{ width: `${pct}%`, backgroundColor: seg.color }}
                  title={`${seg.label}: ${formatRupiah(seg.amount)}`}
                />
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#635B54]">
            {categoryShares.map((seg) =>
              seg.amount > 0 ? (
                <span key={seg.type} className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span>{seg.label}:</span>
                  <strong className="font-mono tabular-nums text-[#1F1A17]">
                    {formatRupiah(seg.amount)}
                  </strong>
                </span>
              ) : null
            )}
          </div>
        </div>
      )}

      {/* Calm Warehouse Verification Guidance */}
      {hasReturnCases && (
        <div className="rounded-lg border border-[#E4DFD5] bg-[#FAF0DC]/60 px-4 py-3 text-xs leading-relaxed text-[#1F1A17]">
          <strong>Perlu Cek Gudang:</strong> Baris berwarna kuning muda adalah paket retur yang tercatat sudah terkirim balik. Centang <em>Barang Ada</em> jika fisiknya sudah ada di rak gudang Anda agar tidak ikut diklaim.
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: `Semua (${proposedCases.length})` },
            { id: 'RETURN_PHYSICAL_CHECK', label: 'Cek Fisik Retur' },
            { id: 'SHIPPING_OVERCHARGE', label: 'Selisih Ongkir' },
            { id: 'UNSETTLED_COMPLETED_ORDER', label: 'Belum Cair' },
            { id: 'UNEXPECTED_FEE_DEDUCTION', label: 'Potongan Admin' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`min-h-[36px] cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition ${
                filterType === tab.id
                  ? 'bg-[#1F1A17] text-white'
                  : 'bg-[#F4F1EA] text-[#635B54] hover:bg-[#ECE7DD] hover:text-[#1F1A17]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#635B54]"
            strokeWidth={1.5}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor pesanan atau resi..."
            aria-label="Cari nomor pesanan atau resi"
            className="min-h-[40px] w-full rounded-lg border border-[#E4DFD5] bg-white py-1.5 pr-3 pl-8 text-xs text-[#1F1A17]"
          />
        </div>
      </div>

      {/* Mobile List View (< md) — Zero Horizontal Scroll */}
      <div className="space-y-3 md:hidden">
        {filteredCases.map((item) => {
          const isExcluded = Boolean(excludedIds[item.orderId]);
          const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
          const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';

          return (
            <div
              key={`mob-${item.orderId}-${item.type}`}
              className={`rounded-xl border border-[#E4DFD5] p-4 ${
                isExcluded
                  ? 'bg-zinc-50 opacity-60'
                  : isReturn
                    ? 'bg-[#FAF0DC]/35'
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
                  className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    URGENCY_CLASS[item.urgency] ?? URGENCY_CLASS.MEDIUM
                  }`}
                >
                  {item.slaDaysRemaining} hari lagi
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-3">
                <span className="rounded bg-[#F4F1EA] px-2 py-0.5 text-[11px] font-medium text-[#1F1A17]">
                  {TYPE_LABEL[item.type] ?? item.type}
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
                    className="min-h-[38px] w-28 rounded-md border border-[#E4DFD5] bg-white px-2.5 py-1 text-right font-mono text-xs tabular-nums disabled:bg-zinc-100"
                  />
                </div>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#635B54]">{item.evidence}</p>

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
                  className="mt-2.5 min-h-[38px] w-full rounded-md border border-[#E4DFD5] bg-white px-3 py-1.5 text-xs text-[#1F1A17]"
                />
              )}

              <label className="mt-2.5 flex min-h-[40px] cursor-pointer items-center gap-2 border-t border-[#E4DFD5] pt-2.5 text-xs font-medium text-[#1F1A17]">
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
      <div className="hidden overflow-x-auto rounded-xl border border-[#E4DFD5] md:block">
        <table className="w-full min-w-[780px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E4DFD5] bg-[#F4F1EA] text-[11px] font-semibold text-[#635B54]">
              <th className="px-4 py-3">Status Gudang</th>
              <th className="px-4 py-3">Pesanan &amp; Kurir</th>
              <th className="px-4 py-3">Jenis Selisih</th>
              <th className="px-4 py-3">Batas Klaim</th>
              <th className="px-4 py-3">Nominal Klaim (Rp)</th>
              <th className="px-4 py-3">Rincian &amp; Catatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4DFD5] bg-white">
            {filteredCases.map((item) => {
              const isExcluded = Boolean(excludedIds[item.orderId]);
              const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
              const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';

              return (
                <tr
                  key={`${item.orderId}-${item.type}`}
                  className={
                    isExcluded
                      ? 'bg-zinc-50 opacity-50'
                      : isReturn
                        ? 'bg-[#FAF0DC]/35'
                        : 'hover:bg-[#F4F1EA]/40'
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
                    <span className="font-medium text-[#1F1A17]">
                      {TYPE_LABEL[item.type] ?? item.type}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top font-mono">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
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
                      className="min-h-[36px] w-28 rounded-md border border-[#E4DFD5] bg-white px-2.5 py-1 font-mono text-xs tabular-nums disabled:bg-zinc-100"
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
                        className="mt-2 min-h-[34px] w-full rounded-md border border-[#E4DFD5] bg-white px-2.5 py-1 text-xs text-[#1F1A17]"
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Sticky Bottom Confirmation Bar (clears mobile bottom nav cleanly) */}
      <div className="sticky bottom-[64px] z-20 rounded-xl border border-[#E4DFD5] bg-[#F4F1EA] p-4 shadow-sm lg:bottom-2">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="shrink-0 text-xs font-medium text-[#1F1A17]">
              <strong>{approvedCases.length} pesanan</strong> dipilih •{' '}
              <span className="font-mono font-semibold text-[#C2410C]">
                {formatRupiah(approvedTotalPreview)}
              </span>
            </div>
            <input
              type="text"
              aria-label="Catatan pemeriksa"
              placeholder="Catatan pemeriksa (opsional, masuk ke Surat Banding PDF)..."
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              className="min-h-[40px] w-full rounded-lg border border-[#E4DFD5] bg-white px-3 py-1.5 text-xs text-[#1F1A17]"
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
              className="min-h-[42px] cursor-pointer rounded-lg border border-[#E4DFD5] bg-white px-3 py-2 text-xs font-semibold text-[#635B54] transition hover:border-[#1F1A17] hover:text-[#1F1A17] disabled:opacity-50 sm:px-4"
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
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#9A3412] disabled:cursor-not-allowed disabled:opacity-45 sm:px-5"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{isLoading ? 'Memproses...' : 'Setujui & Buat PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
