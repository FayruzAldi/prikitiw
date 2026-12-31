'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  GitBranch,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { AgentRun } from '@prikitiw/agent-core';
import { buildMarketplaceChatDraft } from '@/lib/disputeDraft';
import { openOrDownloadPdf } from '@/lib/pdfBlob';
import Button from './ui/Button';

export interface CompletedDecisionData {
  run: AgentRun;
  ticketId: string | null;
  storeName?: string | null;
  auditPeriod?: string | null;
  chatDraft?: string | null;
  pdfDownloadUrl: string | null;
  pdfBase64?: string | null;
  pdfFileName?: string | null;
  committedCases?: Array<{
    orderId: string;
    type: string;
    claimAmount: number;
    physicalVerificationNote?: string;
  }>;
  journalEntry: {
    journalId: string;
    totalDebit: number;
    totalCredit: number;
    postedBy?: string;
    lines: Array<{ account: string; debit: number; credit: number }>;
  } | null;
  webhookReceipt: Record<string, unknown> | null;
}

interface StepCompleteProps {
  run: AgentRun;
  decisionData: CompletedDecisionData | null;
  onStartNewAudit: () => void;
  onOpenTrace: () => void;
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function StepComplete({
  run,
  decisionData,
  onStartNewAudit,
  onOpenTrace,
}: StepCompleteProps) {
  const [copiedDraft, setCopiedDraft] = useState(false);

  const reconcileStep = run.steps.find(
    (s) => s.toolName === 'reconcile_orders_and_settlement'
  );
  const summary = (
    reconcileStep?.output as {
      summary?: { totalOrdersScanned: number; totalAnomalies: number };
    } | null
  )?.summary;

  const isCleanAudit = run.status === 'COMPLETED' && summary?.totalAnomalies === 0;
  const isRejected = run.status === 'REJECTED';

  const draftText = useMemo(() => {
    if (decisionData?.chatDraft) return decisionData.chatDraft;
    if (!decisionData?.ticketId) return '';
    return buildMarketplaceChatDraft({
      ticketId: decisionData.ticketId,
      storeName: decisionData.storeName ?? String(run.context?.storeName ?? 'Toko Anda'),
      auditPeriod: decisionData.auditPeriod ?? String(run.context?.auditPeriod ?? '-'),
      totalClaimAmount: decisionData.journalEntry?.totalDebit,
      cases: decisionData.committedCases ?? [],
    });
  }, [decisionData, run]);

  async function handleCopyDraft() {
    if (!draftText || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(draftText);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  }

  if (isRejected) {
    return (
      <div className="max-w-2xl space-y-5">
        <div className="flex items-start gap-3.5 rounded-lg border border-neutral-300 bg-semantic-danger-50 p-5 sm:p-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-50 text-semantic-danger">
            <XCircle className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-secondary-400">
              Pengajuan Banding Dibatalkan
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-neutral-400">
              Sesuai keputusan Anda, tidak ada surat banding PDF maupun jurnal akuntansi
              yang diterbitkan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onOpenTrace}>
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Lihat Ringkasan Agen</span>
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={onStartNewAudit}>
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Mulai Audit Baru</span>
          </Button>
        </div>
      </div>
    );
  }
  if (isCleanAudit) {
    return (
      <div className="w-full space-y-5">
        <div className="w-full rounded-lg border border-primary-500 bg-primary-100 p-5 sm:p-6">
          <h1 className="text-lg font-bold tracking-tight text-secondary-400">
            Laporan Bersih — Tidak Ada Kebocoran Dana (0 Selisih)
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-neutral-400">
            Seluruh{' '}
            <span className="font-sans tabular-nums">
              {summary?.totalOrdersScanned ?? 0}
            </span>{' '}
            pesanan pada laporan Anda cocok dengan dana pencairan. Tidak ada selisih
            ongkir, potongan berlebih, atau retur bermasalah.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onOpenTrace}>
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Lihat Ringkasan Agen</span>
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={onStartNewAudit}>
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Periksa Laporan Lain</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-secondary-400 sm:text-2xl">
            Surat Banding PDF &amp; Jurnal Pembukuan Selesai Dibuat
          </h1>
          <p className="mt-1 font-sans text-xs text-neutral-400 sm:text-sm">
            Nomor Tiket:{' '}
            <strong className="font-semibold tabular-nums text-secondary-400">
              {decisionData?.ticketId ?? '-'}
            </strong>
            {decisionData?.journalEntry?.totalDebit ? (
              <>
                <span className="mx-2 text-neutral-300">•</span>
                Total Klaim:{' '}
                <strong className="font-semibold tabular-nums text-secondary-400">
                  {formatRupiah(decisionData.journalEntry.totalDebit)}
                </strong>
              </>
            ) : null}
          </p>
        </div>

        {(decisionData?.pdfBase64 || decisionData?.pdfDownloadUrl) && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            className="shrink-0"
            onClick={() =>
              openOrDownloadPdf({
                pdfBase64: decisionData?.pdfBase64,
                pdfFileName: decisionData?.pdfFileName,
                fallbackUrl: decisionData?.pdfDownloadUrl,
              })
            }
          >
            Unduh Surat Banding (PDF)
          </Button>
        )}
      </div>

      {/* Draft Chat ke Seller Center */}
      {draftText && (
        <div className="rk-card rounded-lg p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-secondary-400">
                Draft Chat ke Seller Center (Siap Salin)
              </h2>
              <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
                Salin pesan ini lalu kirim ke Live Chat / Pusat Bantuan Shopee atau
                TikTok Shop sambil melampirkan PDF Paket Bukti Banding.
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              className="shrink-0"
              onClick={handleCopyDraft}
            >
              {copiedDraft ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Tersalin!</span>
                </>
              ) : (
                <span>Salin Draf Pesan</span>
              )}
            </Button>
          </div>

          <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-lg border border-primary-500 bg-primary-100 p-4 font-sans text-xs leading-relaxed text-secondary-400">
            {draftText}
          </pre>
        </div>
      )}

      {/* Jurnal & Tanda Terima */}
      <div className="grid gap-5 lg:grid-cols-2">
        {decisionData?.journalEntry && (
          <div className="rk-card rounded-lg p-5 sm:p-6">
            <h2 className="text-sm font-bold text-secondary-400 sm:text-base">
              Jurnal Penyesuaian Otomatis (
              <span className="font-sans tabular-nums">
                {decisionData.journalEntry.journalId}
              </span>
              )
            </h2>
            <p className="mt-1 text-xs text-neutral-400">
              Catatan piutang klaim siap masuk ke pembukuan bulanan toko.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-secondary-400">
                    <th className="py-2 pr-3 font-semibold">Akun</th>
                    <th className="py-2 pr-3 font-semibold">Debit</th>
                    <th className="py-2 font-semibold">Kredit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {decisionData.journalEntry.lines.map((line, idx) => (
                    <tr key={`${line.account}-${idx}`}>
                      <td className="py-2.5 pr-3 text-secondary-400">{line.account}</td>
                      <td className="py-2.5 pr-3 font-sans tabular-nums text-secondary-400">
                        {line.debit > 0 ? formatRupiah(line.debit) : '-'}
                      </td>
                      <td className="py-2.5 font-sans tabular-nums text-secondary-400">
                        {line.credit > 0 ? formatRupiah(line.credit) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {decisionData?.webhookReceipt && (
          <div className="rk-card rounded-lg p-5 sm:p-6">
            <h2 className="text-sm font-bold text-secondary-400 sm:text-base">
              Tanda Terima Pengiriman Tiket
            </h2>
            <p className="mt-1 text-xs text-neutral-400">
              Bukti eksekusi sistem keluar setelah Anda menekan Setujui.
            </p>
            <div className="mt-4 space-y-3 rounded-lg border border-neutral-300 bg-neutral-100 p-4 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-neutral-400">Nomor Tanda Terima</span>
                <span className="font-sans font-semibold tabular-nums text-secondary-400">
                  {String(decisionData.webhookReceipt.receiptId ?? '-')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-neutral-400">Status Pengiriman</span>
                <span className="font-semibold text-semantic-success">
                  Berhasil Terkirim
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="button" variant="outline" size="md" onClick={onOpenTrace}>
          Lihat Ringkasan Agen
        </Button>
        <Button type="button" variant="primary" size="md" onClick={onStartNewAudit}>
          <span>Mulai Audit Baru</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
        </Button>
      </div>
    </div>
  );
}