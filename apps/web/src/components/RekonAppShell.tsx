'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  History,
  Loader2,
  Play,
  ShieldAlert,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import type { AgentRun } from '@prikitiw/agent-core';
import AnomalyBarChart from './AnomalyBarChart';
import ApprovalGatePanel from './ApprovalGatePanel';
import FloatingEspressoNav, { type NavTab } from './FloatingEspressoNav';
import RecoveryGaugeCard from './RecoveryGaugeCard';

interface PresetItem {
  id: 'sample-w49' | 'quick-25' | 'tiktok-en' | 'clean-10';
  label: string;
  subtitle: string;
  storeName: string;
  auditPeriod: string;
  expectedOrders: number;
  expectedAnomalies: number;
}

interface AnalyticsPayload {
  overview: {
    totalRuns: number;
    totalOrdersScanned: number;
    totalDetectedLossRp: number;
    totalCommittedRp: number;
    committedDisputesCount: number;
    pendingApprovalsCount: number;
  };
  byCategory: Array<{ type: string; count: number; amountRp: number }>;
  byCourier: Array<{ courier: string; count: number; amountRp: number }>;
}

interface DecisionApiData {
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
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function RekonAppShell() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [presets, setPresets] = useState<PresetItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);

  const [storeName, setStoreName] = useState('Langkah Lokal Bandung');
  const [auditPeriod, setAuditPeriod] = useState('1-7 Des 2026');
  const [actorName, setActorName] = useState('Raka (Owner)');
  const [orderCsvText, setOrderCsvText] = useState('');
  const [settlementCsvText, setSettlementCsvText] = useState('');

  const [run, setRun] = useState<AgentRun | null>(null);
  const [decisionResult, setDecisionResult] = useState<DecisionApiData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const refreshMetadata = useCallback(async () => {
    try {
      const [presetsRes, analyticsRes] = await Promise.all([
        fetch('/api/v1/presets'),
        fetch('/api/v1/analytics'),
      ]);
      if (presetsRes.ok) {
        const pJson = await presetsRes.json();
        setPresets(pJson.presets ?? pJson.data?.presets ?? []);
      }
      if (analyticsRes.ok) {
        const aJson = await analyticsRes.json();
        setAnalytics(aJson.data ?? aJson);
      }
    } catch {
      // Non-blocking background refresh
    }
  }, []);

  useEffect(() => {
    refreshMetadata();
  }, [refreshMetadata]);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  }

  async function handleStartRun(options: { presetId?: PresetItem['id'] }) {
    setErrorMsg(null);
    setDecisionResult(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presetId: options.presetId,
          storeName: options.presetId ? undefined : storeName,
          auditPeriod: options.presetId ? undefined : auditPeriod,
          actor: actorName,
          orderCsv: options.presetId ? undefined : orderCsvText,
          settlementCsv: options.presetId ? undefined : settlementCsvText,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || json.error || 'Gagal menjalankan audit agen');
      }

      const nextRun: AgentRun = json.run ?? json.data?.run;
      setRun(nextRun);
      await refreshMetadata();

      if (nextRun.status === 'AWAITING_APPROVAL') {
        setActiveTab('approval');
        showToast('Audit selesai: agen berhenti di Physical-Truth Approval Gate.');
      } else if (nextRun.status === 'COMPLETED') {
        setActiveTab('overview');
        showToast('Audit bersih selesai (0 anomali).');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat audit');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmitDecision(payload: {
    decision: 'APPROVE' | 'REJECT';
    excludedOrderIds: string[];
    editedAmounts: Record<string, number>;
    physicalVerificationNotes: Record<string, string>;
    approvalNote: string;
  }) {
    if (!run?.pendingApproval) return;
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/v1/approvals/${run.pendingApproval.approvalId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          runId: run.runId,
          decision: payload.decision,
          actor: actorName,
          excludedOrderIds: payload.excludedOrderIds,
          editedAmounts: payload.editedAmounts,
          physicalVerificationNotes: payload.physicalVerificationNotes,
          approvalNote: payload.approvalNote,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || json.error || 'Gagal memproses keputusan');
      }

      const data: DecisionApiData = json.data ?? json;
      setRun(data.run);
      setDecisionResult(data);
      await refreshMetadata();

      if (payload.decision === 'APPROVE') {
        setActiveTab('ledger');
        showToast(`Tiket ${data.ticketId} disetujui! PDF Paket Banding siap diunduh.`);
      } else {
        setActiveTab('overview');
        showToast('Pengajuan ditolak — seluruh side effect diblokir permanen.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim keputusan');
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
    reader.onload = () => setter(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsText(file);
  }

  const reconcileStep = run?.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
  const stepSummary = (reconcileStep?.output as {
    summary?: {
      totalOrdersScanned: number;
      totalAnomalies: number;
      totalPotentialLossRp: number;
      criticalSlaCount: number;
    };
  } | null)?.summary;

  const pendingApprovalCount = run?.status === 'AWAITING_APPROVAL' ? 1 : 0;
  const committedCount = analytics?.overview.committedDisputesCount ?? 0;

  return (
    <div className="min-h-dvh pb-28">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Greeting Header (inspired by reference left screen) */}
        <header className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B6056]">Selamat datang kembali,</p>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-[#221A15] sm:text-2xl">
                {actorName}
              </h1>
              <span className="rounded-full bg-[#2A201A] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#FAF8F4]">
                REKONGUARD • TIM PRIKITIW
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab(pendingApprovalCount > 0 ? 'approval' : 'audit')}
            aria-label="Notifikasi persetujuan agen"
            className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#DDD6C9] bg-[#F6F3ED] text-[#221A15] shadow-sm transition hover:bg-[#FAF8F4]"
          >
            <Bell className="h-5 w-5" />
            {pendingApprovalCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#C4421A] font-mono text-[10px] font-bold text-white">
                {pendingApprovalCount}
              </span>
            )}
          </button>
        </header>

        {/* AI Insights Banner (inspired by AI Insights strip in reference) */}
        <button
          type="button"
          onClick={() => handleStartRun({ presetId: 'sample-w49' })}
          disabled={isLoading}
          className="earth-card mb-6 flex w-full cursor-pointer items-center justify-between gap-4 p-4 text-left transition hover:bg-[#FAF8F4] disabled:opacity-60"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#C4421A] text-white">
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
            </div>
            <div>
              <div className="text-sm font-bold text-[#221A15]">
                AI Insights • Agen Auditor Rekonsiliasi 4 Pilar
              </div>
              <p className="text-xs text-[#6B6056]">
                {run
                  ? `Mode planner: ${run.plannerMode ?? 'primary'} • Status: ${run.status}`
                  : 'Klik di sini untuk menjalankan 1-Klik Demo Audit 180 Resi (Shopee W49)'}
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-[#6B6056]" />
        </button>

        {/* Live Toast */}
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 flex items-center gap-2 rounded-2xl border border-[#2B7A50]/30 bg-[#E4F2EA] px-4 py-3 text-xs font-semibold text-[#2B7A50]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2 rounded-2xl border border-[#C4421A]/30 bg-[#FBECE7] px-4 py-3 text-xs font-semibold text-[#C4421A]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Hero Gauge + Analytics Chart */}
            <div className="grid gap-6 lg:grid-cols-2">
              <RecoveryGaugeCard
                totalPotentialLossRp={
                  stepSummary?.totalPotentialLossRp ?? analytics?.overview.totalDetectedLossRp ?? 0
                }
                committedAmountRp={analytics?.overview.totalCommittedRp ?? 0}
                totalOrdersScanned={
                  stepSummary?.totalOrdersScanned ?? analytics?.overview.totalOrdersScanned ?? 0
                }
                totalAnomalies={stepSummary?.totalAnomalies ?? 0}
                criticalSlaCount={stepSummary?.criticalSlaCount ?? 0}
                runStatus={run?.status ?? null}
              />

              <AnomalyBarChart
                byCategory={analytics?.byCategory ?? []}
                byCourier={analytics?.byCourier ?? []}
              />
            </div>

            {/* Quick Actions (4 Ready-to-Run Demo Presets — inspired by Quick Actions row in reference) */}
            <section className="earth-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#221A15]">Quick Actions (Skenario Uji 1-Klik)</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className="cursor-pointer text-xs font-semibold text-[#C4421A] hover:underline"
                >
                  Unggah CSV Sendiri
                </button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(presets.length > 0
                  ? presets
                  : [
                      {
                        id: 'sample-w49' as const,
                        label: 'Demo Utama 180 Resi',
                        subtitle: '20 anomali + retur kritis',
                      },
                      {
                        id: 'quick-25' as const,
                        label: 'Uji Cepat 25 Resi',
                        subtitle: '6 anomali Shopee',
                      },
                      {
                        id: 'tiktok-en' as const,
                        label: 'Header Inggris 15 Resi',
                        subtitle: '4 anomali TikTok EN',
                      },
                      {
                        id: 'clean-10' as const,
                        label: 'Data Bersih 10 Resi',
                        subtitle: '0 anomali • auto-skip',
                      },
                    ]
                ).map((preset, idx) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleStartRun({ presetId: preset.id })}
                    className={`flex min-h-[76px] cursor-pointer flex-col justify-between rounded-2xl p-4 text-left transition disabled:opacity-50 ${
                      idx === 0
                        ? 'bg-[#C4421A] text-white shadow-sm hover:bg-[#A83614]'
                        : 'border border-[#DDD6C9] bg-[#FAF8F4] text-[#221A15] hover:bg-[#E3DDD3]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{preset.label}</span>
                      <Play className="h-3.5 w-3.5 shrink-0" />
                    </div>
                    <span
                      className={`mt-1 text-[11px] ${
                        idx === 0 ? 'text-white/85' : 'text-[#6B6056]'
                      }`}
                    >
                      {preset.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Clean Audit Banner (0 Anomalies) */}
            {run?.status === 'COMPLETED' && stepSummary?.totalAnomalies === 0 && (
              <section className="earth-card border-[#2B7A50]/40 bg-[#E4F2EA] p-5">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-[#2B7A50]" />
                  <div>
                    <h2 className="text-base font-bold text-[#221A15]">
                      Audit Bersih — Tidak Ada Kebocoran Dana (0 Anomali)
                    </h2>
                    <p className="mt-0.5 text-xs text-[#221A15]/80">
                      Seluruh {stepSummary.totalOrdersScanned} pesanan cocok dengan Settlement Report. <em>Approval Gate</em> dilewati otomatis tanpa membuat klaim palsu.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Task Decomposition + Recent Audit Log */}
            {run && (
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="earth-card p-5">
                  <h2 className="text-sm font-bold text-[#221A15]">
                    Task Decomposition ({run.steps.length} Sub-Tugas)
                  </h2>
                  <ol className="mt-3 space-y-2">
                    {run.steps.map((step, idx) => (
                      <li
                        key={step.id}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF8F4] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {step.status === 'COMPLETED' && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2B7A50]" />
                          )}
                          {step.status === 'AWAITING_APPROVAL' && (
                            <ShieldAlert className="h-4 w-4 shrink-0 text-[#A96E10]" />
                          )}
                          {step.status === 'REJECTED' && (
                            <XCircle className="h-4 w-4 shrink-0 text-[#C4421A]" />
                          )}
                          {(step.status === 'PENDING' || step.status === 'RUNNING') && (
                            <Clock className="h-4 w-4 shrink-0 text-[#6B6056]" />
                          )}
                          <span className="truncate font-semibold text-[#221A15]">
                            {idx + 1}. {step.title}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-[#6B6056]">
                          {step.status}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="earth-card p-5">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-[#6B6056]" />
                    <h2 className="text-sm font-bold text-[#221A15]">
                      Immutable Audit Log ({run.auditLog.length} Event)
                    </h2>
                  </div>
                  <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 text-xs">
                    {run.auditLog.map((entry) => (
                      <div
                        key={entry.seq}
                        className="flex flex-col gap-1 rounded-xl bg-[#FAF8F4] px-3 py-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-[#221A15]">
                            #{entry.seq} {entry.eventType}
                          </span>
                          <span className="font-mono text-[10px] text-[#6B6056]">
                            {entry.timestamp.slice(11, 19)}
                          </span>
                        </div>
                        <span className="truncate font-mono text-[10px] text-[#6B6056]">
                          {JSON.stringify(entry.details)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* AUDIT CSV UPLOAD TAB */}
        {activeTab === 'audit' && (
          <section className="earth-card-elevated p-6">
            <h2 className="text-lg font-bold text-[#221A15]">Unggah 2 CSV Resmi Seller Center</h2>
            <p className="mt-1 text-xs text-[#6B6056]">
              Cukup unggah <strong>Order Report</strong> &amp; <strong>Income/Settlement Report</strong> (format Indonesia atau Inggris — tanpa perlu CSV log gudang).
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="store-name-input" className="block text-xs font-semibold text-[#221A15]">
                  Nama Toko
                </label>
                <input
                  id="store-name-input"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-[#DDD6C9] bg-[#FAF8F4] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="audit-period-input" className="block text-xs font-semibold text-[#221A15]">
                  Periode Audit
                </label>
                <input
                  id="audit-period-input"
                  value={auditPeriod}
                  onChange={(e) => setAuditPeriod(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-[#DDD6C9] bg-[#FAF8F4] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="actor-name-input" className="block text-xs font-semibold text-[#221A15]">
                  Reviewer (Manusia)
                </label>
                <input
                  id="actor-name-input"
                  value={actorName}
                  onChange={(e) => setActorName(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-[#DDD6C9] bg-[#FAF8F4] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DDD6C9] bg-[#FAF8F4] p-5 text-center transition hover:border-[#C4421A]">
                <Upload className="h-6 w-6 text-[#C4421A]" />
                <span className="mt-2 text-xs font-bold text-[#221A15]">
                  {orderCsvText ? 'Order Report CSV Siap' : 'Pilih Order Report (.csv)'}
                </span>
                <span className="mt-0.5 text-[11px] text-[#6B6056]">Maks. 5 MB</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => handleCsvUpload(e, setOrderCsvText)}
                  className="hidden"
                />
              </label>

              <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DDD6C9] bg-[#FAF8F4] p-5 text-center transition hover:border-[#C4421A]">
                <FileSpreadsheet className="h-6 w-6 text-[#D4A548]" />
                <span className="mt-2 text-xs font-bold text-[#221A15]">
                  {settlementCsvText ? 'Settlement Report CSV Siap' : 'Pilih Income/Settlement (.csv)'}
                </span>
                <span className="mt-0.5 text-[11px] text-[#6B6056]">Maks. 5 MB</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => handleCsvUpload(e, setSettlementCsvText)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={isLoading || !orderCsvText || !settlementCsvText}
                onClick={() => handleStartRun({})}
                className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full bg-[#C4421A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A83614] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Jalankan Audit dari File Unggahan
              </button>
            </div>
          </section>
        )}

        {/* APPROVAL GATE TAB */}
        {activeTab === 'approval' && (
          <div>
            {run?.status === 'AWAITING_APPROVAL' ? (
              <ApprovalGatePanel
                run={run}
                actorName={actorName}
                isLoading={isLoading}
                onSubmitDecision={handleSubmitDecision}
              />
            ) : (
              <div className="earth-card p-8 text-center">
                <ShieldAlert className="mx-auto h-10 w-10 text-[#D4A548]" />
                <h2 className="mt-3 text-base font-bold text-[#221A15]">
                  Tidak Ada Antrean Approval Saat Ini
                </h2>
                <p className="mt-1 text-xs text-[#6B6056]">
                  Jalankan salah satu preset demo di Beranda atau unggah 2 file CSV untuk memicu Physical-Truth Approval Gate.
                </p>
                <button
                  type="button"
                  onClick={() => handleStartRun({ presetId: 'sample-w49' })}
                  className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#C4421A] px-5 py-2 text-xs font-semibold text-white"
                >
                  <Play className="h-3.5 w-3.5" />
                  Muat Demo 180 Resi Sekarang
                </button>
              </div>
            )}
          </div>
        )}

        {/* LEDGER & PDF TAB */}
        {activeTab === 'ledger' && (
          <div className="space-y-6">
            {decisionResult ? (
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="earth-card border-[#2B7A50]/30 bg-[#E4F2EA] p-6">
                  <div className="flex items-center gap-2 text-[#2B7A50]">
                    <FileCheck2 className="h-5 w-5" />
                    <h2 className="font-bold text-[#221A15]">PDF Paket Banding Resmi</h2>
                  </div>
                  <p className="mt-2 text-xs text-[#221A15]/80">
                    Tiket <strong className="font-mono">{decisionResult.ticketId}</strong> resmi dikomit ke ledger setelah otorisasi manusia.
                  </p>
                  {decisionResult.pdfDownloadUrl && (
                    <a
                      href={decisionResult.pdfDownloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#2B7A50] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#236341]"
                    >
                      <FileText className="h-4 w-4" />
                      Buka / Unduh PDF Banding
                    </a>
                  )}
                </div>

                {decisionResult.journalEntry && (
                  <div className="earth-card p-6">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#221A15]">
                      Jurnal Berimbang ({decisionResult.journalEntry.journalId})
                    </h3>
                    <div className="mt-4 space-y-2.5 text-xs">
                      {decisionResult.journalEntry.lines.map((line) => (
                        <div
                          key={line.account}
                          className="flex items-center justify-between border-b border-[#DDD6C9] pb-2"
                        >
                          <span className="text-[#6B6056]">{line.account}</span>
                          <span className="font-mono font-bold tabular-nums text-[#221A15]">
                            {line.debit > 0
                              ? `D ${formatRupiah(line.debit)}`
                              : `K ${formatRupiah(line.credit)}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {decisionResult.webhookReceipt && (
                  <div className="earth-card p-6">
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#221A15]">
                      Webhook Dispatch Receipt
                    </h3>
                    <pre className="mt-3 overflow-x-auto rounded-2xl bg-[#2A201A] p-3.5 font-mono text-[11px] text-[#E4F2EA]">
                      {JSON.stringify(decisionResult.webhookReceipt, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              <div className="earth-card p-8 text-center">
                <FileText className="mx-auto h-10 w-10 text-[#6B6056]" />
                <h2 className="mt-3 text-base font-bold text-[#221A15]">
                  Belum Ada Tiket Banding yang Dikomit
                </h2>
                <p className="mt-1 text-xs text-[#6B6056]">
                  Selesaikan otorisasi di tab <strong>Approval</strong> untuk menerbitkan PDF Paket Banding dan jurnal penyesuaian.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Espresso Pill Dock */}
      <FloatingEspressoNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingApprovalCount={pendingApprovalCount}
        committedCount={committedCount}
      />
    </div>
  );
}
