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
  CRITICAL: 'bg-red-100 text-red-800 border-red-200',
  HIGH: 'bg-amber-100 text-amber-800 border-amber-200',
  MEDIUM: 'bg-sky-100 text-sky-800 border-sky-200',
  EXPIRED: 'bg-slate-200 text-slate-700 border-slate-300',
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
      {/* Header */}
      <header className="mb-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Tech League 2026 • Tim prikitiw
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              4-Pillar Agentic AI + Physical-Truth HITL
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            RekonGuard — Agen Auditor Rekonsiliasi &amp; Sengketa Dana
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Deteksi selisih ongkir, potongan biaya berlebih, pencairan tertahan, dan retur bermasalah dari 2 CSV Seller Center sebelum SLA klaim 7–14 hari kedaluwarsa.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => handleStartRun(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          1-Klik Demo: Audit 180 Resi (W49)
        </button>
      </header>

      {errorMsg && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Input & Upload Panel */}
      <section className="mb-8 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Unggah 2 CSV Resmi Seller Center (Opsional jika pakai 1-Klik Demo)
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Nama Toko</label>
              <input
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Periode Audit</label>
              <input
                value={auditPeriod}
                onChange={(e) => setAuditPeriod(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Reviewer (Manusia)</label>
              <input
                value={actorName}
                onChange={(e) => setActorName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center hover:bg-slate-100">
              <Upload className="h-5 w-5 text-slate-500" />
              <span className="mt-1 text-xs font-medium text-slate-700">
                {orderCsvText ? 'Order Report CSV siap' : 'Pilih Order Report (.csv)'}
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleCsvUpload(e, setOrderCsvText)}
                className="hidden"
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center hover:bg-slate-100">
              <Upload className="h-5 w-5 text-slate-500" />
              <span className="mt-1 text-xs font-medium text-slate-700">
                {settlementCsvText ? 'Settlement Report CSV siap' : 'Pilih Income/Settlement (.csv)'}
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
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Jalankan Audit dari File Unggahan
            </button>
          </div>
        </div>

        {/* Agent Task Decomposition Timeline */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Task Decomposition Agen
            </h2>
            {run && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {run.status}
              </span>
            )}
          </div>

          {!run ? (
            <p className="mt-4 text-sm text-slate-500">
              Klik <strong>1-Klik Demo</strong> untuk melihat agen memecah instruksi menjadi 5 sub-tugas dan berhenti di <em>Approval Gate</em>.
            </p>
          ) : (
            <ol className="mt-4 space-y-2.5">
              {run.steps.map((step, idx) => (
                <li
                  key={step.id}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs"
                >
                  {step.status === 'COMPLETED' && (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                  {step.status === 'AWAITING_APPROVAL' && (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  {step.status === 'REJECTED' && (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  )}
                  {(step.status === 'PENDING' || step.status === 'RUNNING') && (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <div className="font-semibold text-slate-800">
                      {idx + 1}. {step.title}
                    </div>
                    <div className="text-[11px] text-slate-500">{step.toolName}</div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* KPI Summary */}
      {step2Summary?.summary && (
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Total Resi Dipindai</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {step2Summary.summary.totalOrdersScanned} Resi
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {step2Summary.summary.totalSettlementsMatched} cocok di Settlement
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Anomali Terdeteksi</div>
            <div className="mt-1 text-2xl font-bold text-amber-600">
              {step2Summary.summary.totalAnomalies} Kasus
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {step2Summary.summary.criticalSlaCount} kasus SLA kritis (&le; 3 hari)
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Potensi Kebocoran Dana</div>
            <div className="mt-1 text-2xl font-bold text-red-600">
              {formatRupiah(step2Summary.summary.totalPotentialLossRp)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Kalkulasi deterministik 0% halusinasi</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-medium text-slate-500">Kurir Bermasalah Berulang</div>
            <div className="mt-1 text-lg font-bold text-slate-900">
              {step2Summary.flaggedCouriers?.[0]
                ? `${step2Summary.flaggedCouriers[0].courier} (${step2Summary.flaggedCouriers[0].anomalyCount}×)`
                : 'Tidak ada'}
            </div>
            <div className="mt-1 text-xs text-slate-500">Wajib timbang ulang sebelum serah kurir</div>
          </div>
        </section>
      )}

      {/* Physical-Truth HITL Approval Gate */}
      {run?.status === 'AWAITING_APPROVAL' && run.pendingApproval && (
        <section className="mb-8 rounded-2xl border-2 border-amber-300 bg-white p-6 shadow-md">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                <ShieldAlert className="h-3.5 w-3.5" />
                HUMAN-IN-THE-LOOP APPROVAL GATE
              </span>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                Verifikasi Fisik Retur &amp; Otorisasi Nominal Klaim
              </h2>
              <p className="text-sm text-slate-600">
                {run.pendingApproval.impactSummary} Centang retur yang fisiknya <strong>sudah ditemukan di gudang</strong> agar tidak ikut diklaim.
              </p>
            </div>
            <div className="rounded-xl bg-slate-900 px-4 py-3 text-right text-white">
              <div className="text-xs text-slate-300">Total Klaim Final ({approvedCountPreview} kasus)</div>
              <div className="text-xl font-bold">{formatRupiah(approvedTotalPreview)}</div>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3">Kecualikan (Sudah Ada)</th>
                  <th className="py-2.5 pr-3">Order &amp; Resi</th>
                  <th className="py-2.5 pr-3">Tipe Anomali</th>
                  <th className="py-2.5 pr-3">SLA Klaim</th>
                  <th className="py-2.5 pr-3">Nominal Klaim (Bisa Edit)</th>
                  <th className="py-2.5">Bukti &amp; Catatan Fisik Gudang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proposedCases.map((item) => {
                  const isExcluded = Boolean(excludedIds[item.orderId]);
                  const currentAmount = editedAmounts[item.orderId] ?? item.claimAmount;
                  const isReturn = item.type === 'RETURN_PHYSICAL_CHECK';

                  return (
                    <tr key={`${item.orderId}-${item.type}`} className={isExcluded ? 'bg-slate-50 opacity-60' : ''}>
                      <td className="py-3 pr-3 align-top">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isExcluded}
                            onChange={(e) =>
                              setExcludedIds((prev) => ({ ...prev, [item.orderId]: e.target.checked }))
                            }
                            className="h-4 w-4 rounded border-slate-300"
                          />
                          <span className="text-[11px] font-medium text-slate-700">
                            {isReturn ? 'Barang Ada' : 'Kecualikan'}
                          </span>
                        </label>
                      </td>
                      <td className="py-3 pr-3 align-top font-mono">
                        <div className="font-semibold text-slate-900">{item.orderId}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.trackingNumber || '-'} • {item.courier || '-'}
                        </div>
                      </td>
                      <td className="py-3 pr-3 align-top">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-800">
                          {ANOMALY_LABEL[item.type] ?? item.type}
                        </span>
                      </td>
                      <td className="py-3 pr-3 align-top">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            URGENCY_STYLE[item.urgency] ?? URGENCY_STYLE.MEDIUM
                          }`}
                        >
                          {item.slaDaysRemaining} hari ({item.urgency})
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
                          className="w-28 rounded-md border border-slate-300 px-2 py-1 font-mono text-xs disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-3 align-top">
                        <p className="max-w-md text-[11px] text-slate-600">{item.evidence}</p>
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
                            className="mt-1.5 w-full rounded-md border border-amber-200 bg-amber-50/50 px-2 py-1 text-[11px] focus:outline-none"
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="text"
              placeholder="Catatan keputusan reviewer (tersimpan di Audit Log & PDF)..."
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm sm:max-w-md focus:outline-none"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleDecision('REJECT')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
              <button
                type="button"
                disabled={isLoading || approvedCountPreview === 0}
                onClick={() => handleDecision('APPROVE')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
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
        </section>
      )}

      {/* Clean Audit Panel (0 Anomalies) */}
      {run?.status === 'COMPLETED' && step2Summary?.summary?.totalAnomalies === 0 && (
        <section className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-900">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
            <div>
              <h2 className="text-lg font-bold">
                Audit Bersih — Tidak Ada Kebocoran Dana (0 Anomali)
              </h2>
              <p className="mt-1 text-sm text-emerald-800">
                Seluruh {step2Summary.summary.totalOrdersScanned} pesanan cocok dengan laporan pencairan. Tidak ada selisih ongkir, potongan biaya berlebih, pencairan tertahan, maupun retur bermasalah—sehingga <em>Approval Gate</em> dilewati otomatis tanpa membuat tiket klaim.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Completed Result Panel (PDF + Balanced Journal + Webhook Receipt) */}
      {run?.status === 'COMPLETED' && decisionResult && (
        <section className="mb-8 grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-emerald-800">
              <FileCheck2 className="h-5 w-5" />
              <h3 className="font-bold">Paket Bukti Banding PDF Terbit</h3>
            </div>
            <p className="mt-2 text-xs text-emerald-900">
              Tiket <strong>{decisionResult.ticketId}</strong> resmi dikomit setelah otorisasi manusia.
            </p>
            {decisionResult.pdfDownloadUrl && (
              <a
                href={decisionResult.pdfDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <FileText className="h-4 w-4" />
                Buka / Unduh PDF Paket Banding
              </a>
            )}
          </div>

          {decisionResult.journalEntry && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">
                Jurnal Penyesuaian ({decisionResult.journalEntry.journalId})
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {decisionResult.journalEntry.lines.map((line) => (
                  <div key={line.account} className="flex justify-between border-b border-slate-100 pb-1">
                    <span className="text-slate-700">{line.account}</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {line.debit > 0 ? `D ${formatRupiah(line.debit)}` : `K ${formatRupiah(line.credit)}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {decisionResult.webhookReceipt && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Webhook Dispatch Receipt</h3>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] text-emerald-300">
                {JSON.stringify(decisionResult.webhookReceipt, null, 2)}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* Immutable Audit Log */}
      {run && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Immutable Audit Log ({run.auditLog.length} Event)
            </h2>
          </div>
          <div className="mt-3 max-h-60 overflow-y-auto divide-y divide-slate-100 text-xs">
            {run.auditLog.map((entry) => (
              <div key={entry.seq} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-400">#{entry.seq}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-800">
                    {entry.eventType}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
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
