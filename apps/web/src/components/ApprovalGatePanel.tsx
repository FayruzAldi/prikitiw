'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  PackageCheck,
  ShieldAlert,
  Store,
  XCircle,
} from 'lucide-react';
import type { AgentRun, RekonAnomaly } from '@prikitiw/agent-core';

interface ApprovalGatePanelProps {
  run: AgentRun;
  actorName: string;
  isLoading: boolean;
  onSubmitDecision: (payload: {
    decision: 'APPROVE' | 'REJECT';
    excludedOrderIds: string[];
    editedAmounts: Record<string, number>;
    physicalVerificationNotes: Record<string, string>;
    approvalNote: string;
  }) => Promise<void>;
}

const ANOMALY_LABEL: Record<string, string> = {
  RETURN_PHYSICAL_CHECK: 'Retur Cek Fisik',
  SHIPPING_OVERCHARGE: 'Selisih Ongkir',
  UNSETTLED_COMPLETED_ORDER: 'Selesai Belum Cair',
  UNEXPECTED_FEE_DEDUCTION: 'Potongan Admin',
};

const URGENCY_BADGE: Record<string, string> = {
  CRITICAL: 'bg-[#FBECE7] text-[#C4421A]',
  HIGH: 'bg-[#FBF1DC] text-[#A96E10]',
  MEDIUM: 'bg-[#E3DDD3] text-[#221A15]',
  EXPIRED: 'bg-zinc-200 text-zinc-700',
};

const TEAM_REVIEWERS = [
  { initials: 'AF', name: 'Aldi' },
  { initials: 'KH', name: 'khal' },
  { initials: 'NI', name: 'Nafisah' },
  { initials: 'KP', name: 'Khadijah' },
];

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function ApprovalGatePanel({
  run,
  actorName,
  isLoading,
  onSubmitDecision,
}: ApprovalGatePanelProps) {
  const [excludedIds, setExcludedIds] = useState<Record<string, boolean>>({});
  const [editedAmounts, setEditedAmounts] = useState<Record<string, number>>({});
  const [physicalNotes, setPhysicalNotes] = useState<Record<string, string>>({});
  const [approvalNote, setApprovalNote] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  const proposedCases = useMemo(() => {
    const raw = run.pendingApproval?.proposedArgs?.cases;
    if (Array.isArray(raw)) return raw as RekonAnomaly[];
    const pkgStep = run.steps.find((s) => s.toolName === 'generate_dispute_package');
    const fallbackCases = pkgStep?.output?.cases;
    return Array.isArray(fallbackCases) ? (fallbackCases as RekonAnomaly[]) : [];
  }, [run]);

  const filteredCases = useMemo(() => {
    if (filterType === 'ALL') return proposedCases;
    return proposedCases.filter((item) => item.type === filterType);
  }, [proposedCases, filterType]);

  const approvedTotalPreview = useMemo(() => {
    return proposedCases.reduce((sum, item) => {
      if (excludedIds[item.orderId]) return sum;
      const val = editedAmounts[item.orderId] ?? item.claimAmount;
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [proposedCases, excludedIds, editedAmounts]);

  const totalProposedPreview = useMemo(
    () => proposedCases.reduce((sum, item) => sum + item.claimAmount, 0),
    [proposedCases]
  );

  const approvedCountPreview = useMemo(
    () => proposedCases.filter((item) => !excludedIds[item.orderId]).length,
    [proposedCases, excludedIds]
  );

  const ratioPct =
    totalProposedPreview > 0
      ? Math.min(100, Math.round((approvedTotalPreview / totalProposedPreview) * 100))
      : 0;

  if (run.status !== 'AWAITING_APPROVAL' || !run.pendingApproval) {
    return null;
  }

  const storeName = String(run.context?.storeName ?? 'Langkah Lokal Bandung');
  const ticketId = String(run.pendingApproval.proposedArgs?.ticketId ?? 'DRAFT');

  return (
    <section
      aria-label="Physical-Truth Human-in-the-Loop Approval Gate"
      className="earth-card-elevated overflow-hidden p-5 sm:p-7"
    >
      {/* Top Gold Source Card + Centered Totalizer (inspired by Money Transfer screen in reference) */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="gold-hero-card flex flex-col justify-between p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2A201A] px-3 py-1 font-mono text-[11px] font-semibold text-[#FAF8F4]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#D4A548]" />
              PHYSICAL-TRUTH GATE
            </span>
            <span className="font-mono text-xs font-semibold text-[#221A15]/80">{ticketId}</span>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#FAF8F4]/70 p-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C4421A] text-white">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#221A15]">{storeName}</div>
              <div className="font-mono text-xs text-[#6B6056]">
                {approvedCountPreview} dari {proposedCases.length} kasus disetujui
              </div>
            </div>
          </div>

          {/* Reviewer Avatars (Quick Send style in reference) */}
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#221A15]/80">Otorisasi Tim</span>
            <div className="flex -space-x-2">
              {TEAM_REVIEWERS.map((r) => (
                <span
                  key={r.initials}
                  title={r.name}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#DDB25A] bg-[#2A201A] font-mono text-[10px] font-bold text-[#FAF8F4]"
                >
                  {r.initials}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Centered Amount Display + SLA Progress */}
        <div className="flex flex-col justify-between rounded-2xl bg-[#F6F3ED] p-5 lg:col-span-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#6B6056]">
              Total Klaim Final (Disesuaikan Manusia)
            </div>
            <div className="mt-2 font-mono text-4xl font-bold tracking-tight tabular-nums text-[#221A15] sm:text-5xl">
              {formatRupiah(approvedTotalPreview)}
            </div>
            <p className="mt-2 text-xs text-[#6B6056]">
              {run.pendingApproval.impactSummary} Centang retur yang fisiknya <strong>sudah ada di gudang</strong> agar tidak ikut diklaim.
            </p>
          </div>

          {/* Progress Limit Bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#6B6056]">
              <span>Proporsi Klaim Disetujui ({ratioPct}%)</span>
              <span className="font-mono tabular-nums text-[#221A15]">
                Maks. {formatRupiah(totalProposedPreview)}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E3DDD3]">
              <div
                style={{ width: `${ratioPct}%` }}
                className="h-full rounded-full bg-[#C4421A] transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'ALL', label: `Semua (${proposedCases.length})` },
            { id: 'RETURN_PHYSICAL_CHECK', label: 'Retur Cek Fisik' },
            { id: 'SHIPPING_OVERCHARGE', label: 'Selisih Ongkir' },
            { id: 'UNSETTLED_COMPLETED_ORDER', label: 'Belum Cair' },
            { id: 'UNEXPECTED_FEE_DEDUCTION', label: 'Potongan Admin' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterType(pill.id)}
              className={`min-h-[38px] cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filterType === pill.id
                  ? 'bg-[#C4421A] text-white'
                  : 'bg-[#E3DDD3] text-[#6B6056] hover:text-[#221A15]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-[#6B6056]">Reviewer: {actorName}</span>
      </div>

      {/* Cases List / Table */}
      <div className="mt-4 overflow-x-auto rounded-2xl border border-[#DDD6C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#DDD6C9] font-mono text-[11px] uppercase tracking-wider text-[#6B6056]">
              <th className="px-4 py-3">Verifikasi Gudang</th>
              <th className="px-4 py-3">Order &amp; Resi</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Batas SLA</th>
              <th className="px-4 py-3">Nominal Klaim</th>
              <th className="px-4 py-3">Bukti &amp; Catatan Fisik</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDD6C9]/70">
            {filteredCases.map((item) => {
              const isExcluded = Boolean(excludedIds[item.orderId]);
              const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
              const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';

              return (
                <tr
                  key={`${item.orderId}-${item.type}`}
                  className={
                    isExcluded
                      ? 'bg-[#E3DDD3]/40 opacity-55'
                      : isReturn
                        ? 'bg-[#FBF1DC]/55'
                        : 'hover:bg-[#F6F3ED]'
                  }
                >
                  <td className="px-4 py-3.5 align-top">
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isExcluded}
                        onChange={(e) =>
                          setExcludedIds((prev) => ({ ...prev, [item.orderId]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-[#6B6056] accent-[#C4421A]"
                      />
                      <span className="font-semibold text-[#221A15]">
                        {isReturn ? 'Barang Ada' : 'Kecualikan'}
                      </span>
                    </label>
                  </td>
                  <td className="px-4 py-3.5 align-top font-mono">
                    <div className="font-semibold text-[#221A15]">{item.orderId}</div>
                    <div className="text-[11px] text-[#6B6056]">
                      {item.trackingNumber || '-'} • {item.courier || '-'}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <span className="inline-block rounded-full bg-[#E3DDD3] px-2.5 py-1 font-medium text-[#221A15]">
                      {ANOMALY_LABEL[item.type] ?? item.type}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 align-top font-mono">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        URGENCY_BADGE[item.urgency] ?? URGENCY_BADGE.MEDIUM
                      }`}
                    >
                      {item.slaDaysRemaining}h ({item.urgency})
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
                      className="min-h-[40px] w-28 rounded-xl border border-[#DDD6C9] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums disabled:bg-[#E3DDD3]"
                    />
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <p className="max-w-md text-[11px] leading-relaxed text-[#6B6056]">{item.evidence}</p>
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
                        className="mt-2 min-h-[38px] w-full rounded-xl border border-[#D4A548] bg-white px-3 py-1 text-xs text-[#221A15]"
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Decision Action Footer */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1">
          <label htmlFor="approval-note-input" className="sr-only">
            Catatan keputusan reviewer
          </label>
          <input
            id="approval-note-input"
            type="text"
            placeholder="Catatan keputusan reviewer (tersimpan di Audit Log & PDF banding)..."
            value={approvalNote}
            onChange={(e) => setApprovalNote(e.target.value)}
            className="min-h-[46px] w-full rounded-2xl border border-[#DDD6C9] bg-[#F6F3ED] px-4 py-2 text-sm text-[#221A15] placeholder:text-[#6B6056]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
            className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border border-[#C4421A]/40 bg-[#FBECE7] px-5 py-2.5 text-sm font-semibold text-[#C4421A] transition hover:bg-[#C4421A]/15 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </button>

          <button
            type="button"
            disabled={isLoading || approvedCountPreview === 0}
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
            className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-[#C4421A] px-6 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#A83614] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PackageCheck className="h-4 w-4" />
            )}
            Approve &amp; Terbitkan PDF
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#6B6056]">
        <CheckCircle2 className="h-3.5 w-3.5 text-[#2B7A50]" />
        <span>
          Keputusan dicatat ke <em>immutable audit log</em> dan langsung menerbitkan jurnal berimbang (Debit = Credit) + PDF Paket Banding.
        </span>
      </div>
    </section>
  );
}
