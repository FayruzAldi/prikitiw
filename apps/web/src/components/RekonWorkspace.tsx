'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { AgentRun } from '@prikitiw/agent-core';
import { loadHistoryEntries, saveHistoryEntry } from '@/lib/pdfBlob';
import AgentTraceView from './AgentTraceView';
import AppSidebar, { type WorkspaceSection } from './AppSidebar';
import HistoryLedgerView from './HistoryLedgerView';
import StepComplete, { type CompletedDecisionData } from './StepComplete';
import StepIndicator, { type AuditStepNumber } from './StepIndicator';
import StepReviewGate from './StepReviewGate';
import StepUpload, { type PresetOption } from './StepUpload';
import HeroBanner from './HeroBanner';
import StepScanning from './StepScanning';

const FALLBACK_PRESETS: PresetOption[] = [
  {
    id: 'sample-w49',
    label: 'Toko Sepatu Bandung (180 resi)',
    subtitle: '20 selisih: retur kritis, selisih ongkir J&T, belum cair, potongan admin',
    storeName: 'Langkah Lokal Bandung',
    auditPeriod: '1-7 Des 2026',
    expectedOrders: 180,
    expectedAnomalies: 20,
  },
  {
    id: 'quick-25',
    label: 'Uji Cepat Shopee (25 resi)',
    subtitle: '6 selisih dana — cocok untuk verifikasi cepat',
    storeName: 'Toko Cepat Bandung',
    auditPeriod: '2-7 Des 2026',
    expectedOrders: 25,
    expectedAnomalies: 6,
  },
  {
    id: 'tiktok-en',
    label: 'TikTok Shop Format Inggris (15 resi)',
    subtitle: '4 selisih + menguji pemetaan kolom otomatis Bahasa Inggris',
    storeName: 'Urban Wear TikTok Shop',
    auditPeriod: '2-7 Des 2026',
    expectedOrders: 15,
    expectedAnomalies: 4,
  },
  {
    id: 'clean-10',
    label: 'Laporan Bersih (10 resi)',
    subtitle: '0 selisih dana — menguji status Audit Bersih',
    storeName: 'Kopi Bersih Nusantara',
    auditPeriod: '2-6 Des 2026',
    expectedOrders: 10,
    expectedAnomalies: 0,
  },
];

export default function RekonWorkspace() {
  const [section, setSection] = useState<WorkspaceSection>('audit');
  const [step, setStep] = useState<AuditStepNumber>(1);
  const [presets, setPresets] = useState<PresetOption[]>(FALLBACK_PRESETS);
  const [historyCount, setHistoryCount] = useState(0);

  const [storeName, setStoreName] = useState('Langkah Lokal Bandung');
  const [auditPeriod, setAuditPeriod] = useState('1-7 Des 2026');
  const [actorName, setActorName] = useState('Raka (Owner)');
  const [orderCsvText, setOrderCsvText] = useState('');
  const [settlementCsvText, setSettlementCsvText] = useState('');
  const [orderFileName, setOrderFileName] = useState('');
  const [settlementFileName, setSettlementFileName] = useState('');

  const [run, setRun] = useState<AgentRun | null>(null);
  const [decisionData, setDecisionData] = useState<CompletedDecisionData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const refreshCounts = useCallback(async () => {
    const localCount = loadHistoryEntries().length;
    if (localCount > 0) setHistoryCount(localCount);

    try {
      const [presetsRes, disputesRes] = await Promise.all([
        fetch('/api/v1/presets'),
        fetch('/api/v1/disputes?page=1&limit=1'),
      ]);
      if (presetsRes.ok) {
        const pJson = await presetsRes.json();
        const list = pJson.presets ?? pJson.data?.presets;
        if (Array.isArray(list) && list.length > 0) setPresets(list);
      }
      if (disputesRes.ok) {
        const dJson = await disputesRes.json();
        const pdfs = dJson.data?.pdfs ?? dJson.pdfs ?? [];
        setHistoryCount(Math.max(localCount, pdfs.length));
      }
    } catch {
      // ignore non-blocking refresh error
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  }

  async function startAudit(presetId?: PresetOption['id']) {
    setErrorMsg(null);
    setDecisionData(null);
    setIsLoading(true);
    setLoadingLabel('Memindai laporan pesanan dan pencairan...');

    try {
      const MIN_SCAN_DURATION = 5000;

      const [res] = await Promise.all([
        fetch('/api/v1/runs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            presetId,
            storeName: presetId ? undefined : storeName,
            auditPeriod: presetId ? undefined : auditPeriod,
            actor: actorName,
            orderCsv: presetId ? undefined : orderCsvText,
            settlementCsv: presetId ? undefined : settlementCsvText,
          }),
        }),
        new Promise((resolve) => setTimeout(resolve, MIN_SCAN_DURATION)),
      ]);

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || json.error || 'Gagal memeriksa laporan CSV.');
      }

      const nextRun: AgentRun = json.run ?? json.data?.run;
      setRun(nextRun);
      if (nextRun.context?.storeName) setStoreName(String(nextRun.context.storeName));
      if (nextRun.context?.auditPeriod) setAuditPeriod(String(nextRun.context.auditPeriod));
      await refreshCounts();

      if (nextRun.status === 'AWAITING_APPROVAL') {
        setStep(2);
        showToast('Pemindaian selesai. Silakan periksa daftar selisih dan fisik retur.');
      } else {
        setStep(3);
        showToast('Pemindaian selesai: tidak ditemukan selisih dana.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat memindai laporan.');
    } finally {
      setIsLoading(false);
      setLoadingLabel('');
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
          runSnapshot: run,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || json.error || 'Gagal menyimpan keputusan.');
      }

      const data: CompletedDecisionData = json.data ?? json;
      setRun(data.run);
      setDecisionData(data);
      setStep(3);

      if (payload.decision === 'APPROVE' && data.ticketId && data.pdfBase64) {
        saveHistoryEntry({
          ticketId: data.ticketId,
          storeName: data.storeName ?? storeName,
          auditPeriod: data.auditPeriod ?? auditPeriod,
          chatDraft: data.chatDraft ?? undefined,
          pdfFileName: data.pdfFileName ?? `${data.ticketId}_Paket_Banding.pdf`,
          pdfBase64: data.pdfBase64,
          pdfDownloadUrl: data.pdfDownloadUrl,
          journalEntry: data.journalEntry,
          committedCases: data.committedCases ?? [],
          createdAt: new Date().toISOString(),
        });
      }

      await refreshCounts();

      if (payload.decision === 'APPROVE') {
        showToast(`Surat banding ${data.ticketId} siap diunduh.`);
      } else {
        showToast('Pengajuan banding dibatalkan.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan keputusan.');
    } finally {
      setIsLoading(false);
    }
  }

  const pendingCount = run?.status === 'AWAITING_APPROVAL' ? 1 : 0;
  const canVisitStep2 = run?.status === 'AWAITING_APPROVAL';
  const canVisitStep3 = run?.status === 'COMPLETED' || run?.status === 'REJECTED';

  return (
    <div className="flex min-h-dvh flex-col bg-white lg:flex-row">
      {/* <AppSidebar
        activeSection={section}
        onSelectSection={setSection}
        pendingCount={pendingCount}
        historyCount={historyCount}
        storeName={storeName}
        actorName={actorName}
      /> */}

      <main className="min-w-0 flex-1 px-4 pt-5 pb-24 sm:px-8 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-5xl">
          {toastMsg && (
            <div
              role="status"
              aria-live="polite"
              className="mb-5 flex items-center gap-2 rounded-lg border border-border-hairline bg-status-success/10 px-4 py-2.5 text-xs font-medium text-status-success"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{toastMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-center gap-2 rounded-lg border border-border-hairline bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{errorMsg}</span>
            </div>
          )}
          {section === 'audit' && (
            <div className="space-y-6 sm:space-y-7">
              {step === 1 && !(isLoading && loadingLabel) && (
                <HeroBanner
                  onStartClick={() => {
                    document
                      .getElementById('upload-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              )}

              <div id="upload-section" className="scroll-mt-6">
                <StepIndicator
                  currentStep={isLoading && loadingLabel ? 2 : step}
                  canVisitStep2={canVisitStep2}
                  canVisitStep3={canVisitStep3}
                  onSelectStep={(nextStep) => setStep(nextStep)}
                />
              </div>

              {isLoading && loadingLabel ? (
                <StepScanning label={loadingLabel} />
              ) : (
                <>
                  {step === 1 && (
                    <StepUpload
                      presets={presets}
                      storeName={storeName}
                      auditPeriod={auditPeriod}
                      actorName={actorName}
                      orderCsvText={orderCsvText}
                      settlementCsvText={settlementCsvText}
                      orderFileName={orderFileName}
                      settlementFileName={settlementFileName}
                      isLoading={isLoading}
                      loadingLabel={loadingLabel}
                      onChangeStoreName={setStoreName}
                      onChangeAuditPeriod={setAuditPeriod}
                      onChangeActorName={setActorName}
                      onOrderCsvUpload={(txt, name) => {
                        setOrderCsvText(txt);
                        setOrderFileName(name);
                      }}
                      onSettlementCsvUpload={(txt, name) => {
                        setSettlementCsvText(txt);
                        setSettlementFileName(name);
                      }}
                      onRunCustom={() => startAudit()}
                      onRunPreset={(id) => startAudit(id)}
                    />
                  )}

                  {step === 2 && run && (
                    <StepReviewGate
                      run={run}
                      actorName={actorName}
                      isLoading={isLoading}
                      onBackToUpload={() => setStep(1)}
                      onSubmitDecision={handleSubmitDecision}
                    />
                  )}

                  {step === 3 && run && (
                    <StepComplete
                      run={run}
                      decisionData={decisionData}
                      onStartNewAudit={() => {
                        setRun(null);
                        setDecisionData(null);
                        setStep(1);
                      }}
                      onOpenTrace={() => setSection('trace')}
                    />
                  )}
                </>
              )}
            </div>
          )}

          {section === 'history' && <HistoryLedgerView />}

          {section === 'trace' && <AgentTraceView run={run} />}

          {section === 'history' && <HistoryLedgerView />}

          {section === 'trace' && <AgentTraceView run={run} />}
        </div>
      </main>
    </div>
  );
}
