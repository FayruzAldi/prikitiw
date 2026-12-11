'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  History,
  Loader2,
  PackageCheck,
  Play,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import type { AgentRun, RekonAnomaly } from '@prikitiw/agent-core';

interface DecisionResponse {
  ok: boolean;
  run: AgentRun;
  ticketId: string | null;
  pdfDownloadUrl: string | null;
  journalEntry: {
    journalId: string;
    totalDebit: number;
    totalCredit: number;
    lines: Array<{ account: string; debit: number; credit: number }>;
  } | null;
  webhookReceipt: Record<string, unknown> | null;
  error?: string;
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

const ANOMALY_LABEL: Record<string, string> = {
  RETURN_PHYSICAL_CHECK: 'Retur Cek Fisik',
  SHIPPING_OVERCHARGE: 'Selisih Ongkir',
  UNSETTLED_COMPLETED_ORDER: 'Selesai Belum Cair',
  UNEXPECTED_FEE_DEDUCTION: 'Potongan Biaya Berlebih',
};

const URGENCY_STYLE: Record<string, string> = {
  CRITICAL: 'bg-[#FEF2F2] text-[#B91C1C] border-[#B91C1C]/40',
  HIGH: 'bg-[#FEF3C7] text-[#B45309] border-[#B45309]/40',
  MEDIUM: 'bg-zinc-100 text-zinc-700 border-zinc-300',
  EXPIRED: 'bg-zinc-200 text-zinc-800 border-zinc-400',
};

export default function RekonDashboard() {
  const [storeName, setStoreName] = useState('Langkah Lokal Bandung');
  const [auditPeriod, setAuditPeriod] = useState('1-7 Des 2026');
  const [actorName, setActorName] = useState('Raka (Owner)');
  const [orderCsvText, setOrderCsvText] = useState('');
  const [settlementCsvText, setSettlementCsvText] = useState('');

  const [run, setRun] = useState<AgentRun | null>(null);
  const [decisionResult, setDecisionResult] = useState<DecisionResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // HITL State
  const [excludedIds, setExcludedIds] = useState<Record<string, boolean>>({});
  const [editedAmounts, setEditedAmounts] = useState<Record<string, number>>({});
  const [physicalNotes, setPhysicalNotes] = useState<Record<string, string>>({});
  const [approvalNote, setApprovalNote] = useState('');

  const reconcileStep = run?.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
  const step2Summary = (reconcileStep?.output ?? run?.stepOutputs?.['step-2']) as
    | {
      summary?: {
        totalOrdersScanned: number;
        totalSettlementsMatched: number;
        totalAnomalies: number;
        totalPotentialLossRp: number;
        criticalSlaCount: number;
      };
      flaggedCouriers?: Array<{ courier: string; anomalyCount: number }>;
    }
    | undefined;

  const proposedCases = useMemo(() => {
    const raw = run?.pendingApproval?.proposedArgs?.cases;
    if (Array.isArray(raw)) return raw as RekonAnomaly[];
    const pkgStep = run?.steps.find((s) => s.toolName === 'generate_dispute_package');
    const fallbackCases = pkgStep?.output?.cases;
    return Array.isArray(fallbackCases) ? (fallbackCases as RekonAnomaly[]) : [];
  }, [run]);

  const approvedTotalPreview = useMemo(() => {
    return proposedCases.reduce((sum, item) => {
      if (excludedIds[item.orderId]) return sum;
      const val = editedAmounts[item.orderId] ?? item.claimAmount;
      return sum + (Number.isFinite(val) ? val : 0);
    }, 0);
  }, [proposedCases, excludedIds, editedAmounts]);

  const approvedCountPreview = useMemo(() => {
    return proposedCases.filter((item) => !excludedIds[item.orderId]).length;
  }, [proposedCases, excludedIds]);

  async function handleStartRun(useSample: boolean) {
    setErrorMsg(null);
    setDecisionResult(null);
    setIsLoading(true);
    setExcludedIds({});
    setEditedAmounts({});
    setPhysicalNotes({});
    setApprovalNote('');

    try {
      const res = await fetch('/api/agent/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          useSample,
          storeName,
          auditPeriod,
          actor: actorName,
          orderCsv: useSample ? undefined : orderCsvText,
          settlementCsv: useSample ? undefined : settlementCsvText,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menjalankan audit agen');
      }
      setRun(data.run);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDecision(decision: 'APPROVE' | 'REJECT') {
    if (!run?.pendingApproval) return;
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const excludedOrderIds = Object.entries(excludedIds)
        .filter(([, checked]) => checked)
        .map(([id]) => id);

      const res = await fetch(`/api/agent/approvals/${run.pendingApproval.approvalId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          runId: run.runId,
          decision,
          actor: actorName,
          excludedOrderIds,
          editedAmounts,
          physicalVerificationNotes: physicalNotes,
          approvalNote,
        }),
      });
      const data = (await res.json()) as DecisionResponse;
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal mengirim keputusan Approval Gate');
      }
      setRun(data.run);
      setDecisionResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setIsLoading(false);
    }
  }

  function handleCsvUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setter(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsText(file);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Masthead Editorial */}
      <header className="ledger-card mb-8 border-[#111827]/20 p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#111827] bg-[#111827] px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                REKONGUARD // LEDGER AUDIT AGENT
              </span>
              <span className="rounded border border-zinc-300 bg-[#F7F6F2] px-2.5 py-0.5 font-mono text-[11px] font-medium text-zinc-700">
                TIM PRIKITIW • TECH LEAGUE 2026 IPB
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              Auditor Rekonsiliasi &amp; Sengketa Dana Seller
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#52525B]">
              Rekonsiliasi 2 CSV Seller Center secara deterministik untuk menangkap selisih ongkir, potongan biaya, pencairan tertahan, dan verifikasi fisik retur sebelum SLA klaim 7–14 hari hangus.
            </p>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleStartRun(true)}
            className="brutal-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 bg-[#111827] px-5 py-3 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            1-Klik Demo: Audit 180 Resi (W49)
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="mb-6 flex items-center gap-2 rounded-md border border-[#B91C1C] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Input & Agent Decomposition */}
      <section className="mb-8 grid gap-6 lg:grid-cols-3">
        <div className="ledger-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#52525B]">
              01 // Sumber Data Audit (2 CSV Seller Center)
            </h2>
            <span className="font-mono text-[11px] text-zinc-500">0% Halusinasi Matematika</span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Nama Toko</label>
              <input
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-[#F7F6F2]/50 px-3 py-2 text-sm focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Periode Audit</label>
              <input
                value={auditPeriod}
                onChange={(e) => setAuditPeriod(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-[#F7F6F2]/50 px-3 py-2 text-sm focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827]">Reviewer (Manusia)</label>
              <input
                value={actorName}
                onChange={(e) => setActorName(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-[#F7F6F2]/50 px-3 py-2 text-sm focus:border-[#111827] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-zinc-400 bg-[#F7F6F2] px-4 py-4 text-center transition hover:border-[#111827] hover:bg-zinc-100">
              <Upload className="h-5 w-5 text-[#111827]" />
              <span className="mt-1.5 font-mono text-xs font-medium text-[#111827]">
                {orderCsvText ? '✓ Order Report CSV siap' : 'Unggah Order Report (.csv)'}
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleCsvUpload(e, setOrderCsvText)}
                className="hidden"
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-zinc-400 bg-[#F7F6F2] px-4 py-4 text-center transition hover:border-[#111827] hover:bg-zinc-100">
              <Upload className="h-5 w-5 text-[#111827]" />
              <span className="mt-1.5 font-mono text-xs font-medium text-[#111827]">
                {settlementCsvText ? '✓ Settlement Report CSV siap' : 'Unggah Income/Settlement (.csv)'}
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleCsvUpload(e, setSettlementCsvText)}
                className="hidden"
              />
            </label>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={isLoading || !orderCsvText || !settlementCsvText}
              onClick={() => handleStartRun(false)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#111827] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F7F6F2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Jalankan Audit dari File Unggahan
            </button>
          </div>
        </div>

        {/* Agent Task Decomposition */}
        <div className="ledger-card p-5">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#52525B]">
              02 // Task Decomposition
            </h2>
            {run && (
              <span className="rounded border border-[#111827] bg-[#F7F6F2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111827]">
                {run.status}
              </span>
            )}
          </div>

          {!run ? (
            <p className="mt-4 text-sm text-[#52525B]">
              Klik <strong>1-Klik Demo</strong> untuk melihat agen memecah instruksi menjadi 5 sub-tugas dan berhenti tepat di <em>Approval Gate</em>.
            </p>
          ) : (
            <ol className="mt-4 space-y-2">
              {run.steps.map((step, idx) => (
                <li
                  key={step.id}
                  className="flex items-start gap-2.5 rounded-md border border-zinc-200 bg-[#F7F6F2]/70 p-2.5 text-xs"
                >
                  {step.status === 'COMPLETED' && (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  )}
                  {step.status === 'AWAITING_APPROVAL' && (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  )}
                  {step.status === 'REJECTED' && (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                  )}
                  {(step.status === 'PENDING' || step.status === 'RUNNING') && (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-[#111827]">
                      {idx + 1}. {step.title}
                    </div>
                    <div className="truncate font-mono text-[11px] text-[#52525B]">{step.toolName}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* KPI Strip */}
      {step2Summary?.summary && (
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="ledger-card p-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              Total Resi Dipindai
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#111827]">
              {step2Summary.summary.totalOrdersScanned} Resi
            </div>
            <div className="mt-1 text-xs text-[#52525B]">
              {step2Summary.summary.totalSettlementsMatched} cocok di Settlement
            </div>
          </div>

          <div className="ledger-card p-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              Anomali Terdeteksi
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#B45309]">
              {step2Summary.summary.totalAnomalies} Kasus
            </div>
            <div className="mt-1 text-xs text-[#52525B]">
              {step2Summary.summary.criticalSlaCount} kasus SLA kritis (&le; 3 hari)
            </div>
          </div>

          <div className="ledger-card p-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              Potensi Kebocoran Dana
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#B91C1C]">
              {formatRupiah(step2Summary.summary.totalPotentialLossRp)}
            </div>
            <div className="mt-1 text-xs text-[#52525B]">Kalkulasi deterministik lintas-CSV</div>
          </div>

          <div className="ledger-card p-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B]">
              Kurir Bermasalah Berulang
            </div>
            <div className="mt-2 text-lg font-bold text-[#111827]">
              {step2Summary.flaggedCouriers?.[0]
                ? `${step2Summary.flaggedCouriers[0].courier} (${step2Summary.flaggedCouriers[0].anomalyCount}×)`
                : 'Tidak ada'}
            </div>
            <div className="mt-1 text-xs text-[#52525B]">Wajib timbang ulang sebelum serah kurir</div>
          </div>
        </section>
      )}

      {/* Physical-Truth HITL Approval Gate (Centerpiece) */}
      {run?.status === 'AWAITING_APPROVAL' && run.pendingApproval && (
        <section className="brutal-gate mb-8 overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-[#111827] bg-[#FEF3C7] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded border border-[#111827] bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#B45309]">
                <ShieldAlert className="h-3.5 w-3.5" />
                PHYSICAL-TRUTH APPROVAL GATE
              </span>
              <h2 className="mt-2 text-xl font-bold text-[#111827]">
                Verifikasi Fisik Retur &amp; Otorisasi Nominal Klaim
              </h2>
              <p className="mt-0.5 text-sm text-zinc-800">
                {run.pendingApproval.impactSummary} Centang retur yang fisiknya <strong>sudah ditemukan di gudang</strong> agar tidak ikut diklaim.
              </p>
            </div>
            <div className="shrink-0 rounded-md border border-[#111827] bg-[#111827] px-5 py-3 text-right text-white">
              <div className="font-mono text-[11px] text-zinc-300">
                TOTAL KLAIM FINAL ({approvedCountPreview} KASUS)
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums">
                {formatRupiah(approvedTotalPreview)}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto p-6">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-300 font-mono text-[11px] uppercase tracking-wider text-[#52525B]">
                  <th className="py-2.5 pr-3">Cek Gudang</th>
                  <th className="py-2.5 pr-3">Order &amp; Resi</th>
                  <th className="py-2.5 pr-3">Tipe Anomali</th>
                  <th className="py-2.5 pr-3">SLA Klaim</th>
                  <th className="py-2.5 pr-3">Nominal Klaim</th>
                  <th className="py-2.5">Bukti &amp; Catatan Fisik</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {proposedCases.map((item) => {
                  const isExcluded = Boolean(excludedIds[item.orderId]);
                  const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
                  const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';

                  return (
                    <tr
                      key={`${item.orderId}-${item.type}`}
                      className={
                        isExcluded
                          ? 'bg-zinc-100/80 opacity-55'
                          : isReturn
                            ? 'bg-[#FEF3C7]/25'
                            : 'hover:bg-[#F7F6F2]/60'
                      }
                    >
                      <td className="py-3 pr-3 align-top">
                        <label className="inline-flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={isExcluded}
                            onChange={(e) =>
                              setExcludedIds((prev) => ({ ...prev, [item.orderId]: e.target.checked }))
                            }
                            className="h-4 w-4 rounded border-zinc-400 accent-[#111827]"
                          />
                          <span className="font-medium text-[#111827]">
                            {isReturn ? 'Barang Ada' : 'Kecualikan'}
                          </span>
                        </label>
                      </td>
                      <td className="py-3 pr-3 align-top font-mono">
                        <div className="font-semibold text-[#111827]">{item.orderId}</div>
                        <div className="text-[11px] text-[#52525B]">
                          {item.trackingNumber || '-'} • {item.courier || '-'}
                        </div>
                      </td>
                      <td className="py-3 pr-3 align-top">
                        <span className="inline-block rounded border border-zinc-300 bg-[#F7F6F2] px-2 py-0.5 font-medium text-[#111827]">
                          {ANOMALY_LABEL[item.type] ?? item.type}
                        </span>
                      </td>
                      <td className="py-3 pr-3 align-top font-mono">
                        <span
                          className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${
                            URGENCY_STYLE[item.urgency] ?? URGENCY_STYLE.MEDIUM
                          }`}
                        >
                          {item.slaDaysRemaining}h ({item.urgency})
                        </span>
                      </td>
                      <td className="py-3 pr-3 align-top">
                        <input
                          type="number"
                          disabled={isExcluded}
                          value={currentAmount}
                          onChange={(e) =>
                            setEditedAmounts((prev) => ({
                              ...prev,
                              [item.orderId]: Number(e.target.value),
                            }))
                          }
                          className="w-28 rounded border border-zinc-300 bg-white px-2 py-1 font-mono text-xs tabular-nums focus:border-[#111827] focus:outline-none disabled:bg-zinc-100"
                        />
                      </td>
                      <td className="py-3 align-top">
                        <p className="max-w-md text-[11px] text-[#52525B]">{item.evidence}</p>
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
                            className="mt-1.5 w-full rounded border border-[#B45309]/40 bg-white px-2 py-1 text-[11px] focus:border-[#111827] focus:outline-none"
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-6 flex flex-col gap-3 border-t border-zinc-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                placeholder="Catatan keputusan reviewer (tersimpan di Audit Log & PDF)..."
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-[#F7F6F2]/60 px-3 py-2 text-sm sm:max-w-md focus:border-[#111827] focus:bg-white focus:outline-none"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleDecision('REJECT')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#B91C1C] bg-[#FEF2F2] px-4 py-2.5 text-sm font-semibold text-[#B91C1C] hover:bg-red-100 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
                <button
                  type="button"
                  disabled={isLoading || approvedCountPreview === 0}
                  onClick={() => handleDecision('APPROVE')}
                  className="brutal-btn inline-flex cursor-pointer items-center gap-1.5 bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <PackageCheck className="h-4 w-4" />
                  )}
                  Approve, Komit Ledger &amp; Terbitkan PDF
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Clean Audit Panel (0 Anomalies) */}
      {run?.status === 'COMPLETED' && step2Summary?.summary?.totalAnomalies === 0 && (
        <section className="ledger-card mb-8 border-[#047857] bg-[#ECFDF5] p-6">
          <div className="flex items-center gap-3 text-[#047857]">
            <CheckCircle2 className="h-6 w-6 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                Audit Bersih — Tidak Ada Kebocoran Dana (0 Anomali)
              </h2>
              <p className="mt-1 text-sm text-zinc-700">
                Seluruh {step2Summary.summary.totalOrdersScanned} pesanan cocok dengan laporan pencairan. Tidak ada selisih ongkir, potongan biaya berlebih, pencairan tertahan, maupun retur bermasalah—sehingga <em>Approval Gate</em> dilewati otomatis tanpa membuat tiket klaim.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Completed Result Panel (PDF + Balanced Journal + Webhook Receipt) */}
      {run?.status === 'COMPLETED' && decisionResult && (
        <section className="mb-8 grid gap-6 lg:grid-cols-3">
          <div className="ledger-card border-[#047857] bg-[#ECFDF5] p-5">
            <div className="flex items-center gap-2 text-[#047857]">
              <FileCheck2 className="h-5 w-5" />
              <h3 className="font-bold text-[#111827]">Paket Bukti Banding PDF Terbit</h3>
            </div>
            <p className="mt-2 text-xs text-zinc-700">
              Tiket <strong className="font-mono">{decisionResult.ticketId}</strong> resmi dikomit setelah otorisasi manusia.
            </p>
            {decisionResult.pdfDownloadUrl && (
              <a
                href={decisionResult.pdfDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="brutal-btn mt-4 inline-flex items-center gap-2 bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <FileText className="h-4 w-4" />
                Buka / Unduh PDF Paket Banding
              </a>
            )}
          </div>

          {decisionResult.journalEntry && (
            <div className="ledger-card p-5">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111827]">
                Jurnal Penyesuaian ({decisionResult.journalEntry.journalId})
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {decisionResult.journalEntry.lines.map((line) => (
                  <div key={line.account} className="flex justify-between border-b border-zinc-200 pb-1.5">
                    <span className="text-[#52525B]">{line.account}</span>
                    <span className="font-mono font-semibold tabular-nums text-[#111827]">
                      {line.debit > 0 ? `D ${formatRupiah(line.debit)}` : `K ${formatRupiah(line.credit)}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {decisionResult.webhookReceipt && (
            <div className="ledger-card p-5">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#111827]">
                Webhook Dispatch Receipt
              </h3>
              <pre className="mt-2 overflow-x-auto rounded border border-zinc-800 bg-[#111827] p-3 font-mono text-[11px] text-emerald-400">
                {JSON.stringify(decisionResult.webhookReceipt, null, 2)}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* Immutable Audit Log */}
      {run && (
        <section className="ledger-card p-5">
          <div className="flex items-center gap-2 border-b border-zinc-200 pb-3">
            <History className="h-4 w-4 text-[#52525B]" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#52525B]">
              Immutable Audit Log ({run.auditLog.length} Event)
            </h2>
          </div>
          <div className="mt-2 max-h-60 divide-y divide-zinc-100 overflow-y-auto text-xs">
            {run.auditLog.map((entry) => (
              <div key={entry.seq} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-zinc-400">#{entry.seq}</span>
                  <span className="rounded border border-zinc-200 bg-[#F7F6F2] px-2 py-0.5 font-mono font-semibold text-[#111827]">
                    {entry.eventType}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#52525B]">
                  {JSON.stringify(entry.details)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
