'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  GitBranch,
  MessageSquareText,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { AgentRun } from '@prikitiw/agent-core';
import { buildMarketplaceChatDraft } from '@/lib/disputeDraft';
import { openOrDownloadPdf } from '@/lib/pdfBlob';
import { DisputePdfIcon } from './icons/RekonIcons';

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

  const reconcileStep = run.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
  const summary = (reconcileStep?.output as {
    summary?: { totalOrdersScanned: number; totalAnomalies: number };
  } | null)?.summary;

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
        <div className="rk-card flex items-start gap-3.5 rounded-2xl border-[#F1C4B4] bg-[#FCEEE9] p-5 sm:p-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#C2410C] shadow-2xs">
            <XCircle className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-[#1F1A17]">Pengajuan Banding Dibatalkan</h1>
            <p className="mt-1 text-sm leading-relaxed text-[#635B54]">
              Sesuai keputusan Anda, tidak ada surat banding PDF maupun jurnal akuntansi yang diterbitkan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onStartNewAudit}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#9A3412]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Mulai Audit Baru</span>
          </button>
          <button
            type="button"
            onClick={onOpenTrace}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#DDD5C7] bg-white px-4 py-2 text-xs font-semibold text-[#1F1A17] hover:bg-[#FAF7F1]"
          >
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Lihat Ringkasan Agen</span>
          </button>
        </div>
      </div>
    );
  }

  if (isCleanAudit) {
    return (
      <div className="max-w-2xl space-y-5">
        <div className="rk-card flex items-start gap-3.5 rounded-2xl border-[#BBDAC9] bg-[#E8F3ED] p-5 sm:p-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1E6B45] shadow-2xs">
            <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-[#1F1A17]">
              Laporan Bersih — Tidak Ada Kebocoran Dana (0 Selisih)
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-[#635B54]">
              Seluruh {summary?.totalOrdersScanned ?? 0} pesanan pada laporan Anda cocok dengan dana pencairan. Tidak ada selisih ongkir, potongan berlebih, atau retur bermasalah.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onStartNewAudit}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#9A3412]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Periksa Laporan Lain</span>
          </button>
          <button
            type="button"
            onClick={onOpenTrace}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#DDD5C7] bg-white px-4 py-2 text-xs font-semibold text-[#1F1A17] hover:bg-[#FAF7F1]"
          >
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Lihat Ringkasan Agen</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rk-card flex flex-col gap-4 rounded-2xl border-[#BBDAC9] bg-[#E8F3ED] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#1E6B45] shadow-xs">
            <DisputePdfIcon className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-[#1F1A17] sm:text-xl">
              Surat Banding PDF &amp; Jurnal Pembukuan Selesai Dibuat
            </h1>
            <p className="mt-1 text-xs text-[#635B54] sm:text-sm">
              Nomor Tiket:{' '}
              <strong className="font-mono text-[#1F1A17]">
                {decisionData?.ticketId ?? '-'}
              </strong>
              {decisionData?.journalEntry?.totalDebit ? (
                <>
                  {' '}
                  • Total Klaim:{' '}
                  <strong className="font-mono text-[#1E6B45]">
                    {formatRupiah(decisionData.journalEntry.totalDebit)}
                  </strong>
                </>
              ) : null}
            </p>
          </div>
        </div>

        {(decisionData?.pdfBase64 || decisionData?.pdfDownloadUrl) && (
          <button
            type="button"
            onClick={() =>
              openOrDownloadPdf({
                pdfBase64: decisionData?.pdfBase64,
                pdfFileName: decisionData?.pdfFileName,
                fallbackUrl: decisionData?.pdfDownloadUrl,
              })
            }
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E6B45] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#175536]"
          >
            <FileDown className="h-4 w-4" strokeWidth={1.75} />
            <span>Unduh Surat Banding (PDF)</span>
          </button>
        )}
      </div>

      {/* Ready-to-Copy Marketplace Chat Draft */}
      {draftText && (
        <div className="rk-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCEEE9] text-[#C2410C]">
                <MessageSquareText className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#1F1A17]">
                  Draf Chat ke Seller Center (Siap Salin)
                </h2>
                <p className="mt-0.5 text-xs text-[#635B54]">
                  Salin pesan ini lalu kirim ke Live Chat / Pusat Bantuan Shopee atau TikTok Shop sambil melampirkan PDF Paket Bukti Banding.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyDraft}
              className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#9A3412]"
            >
              {copiedDraft ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Salin Draf Chat</span>
                </>
              )}
            </button>
          </div>

          <pre className="mt-4 overflow-x-auto rounded-xl border border-[#E2DACD] bg-[#FAF7F1] p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-[#1F1A17]">
            {draftText}
          </pre>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {decisionData?.journalEntry && (
          <div className="rk-card rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-[#1F1A17]">
              Jurnal Penyesuaian Otomatis ({decisionData.journalEntry.journalId})
            </h2>
            <p className="mt-0.5 text-xs text-[#635B54]">
              Catatan piutang klaim siap masuk ke pembukuan bulanan toko.
            </p>
            <table className="mt-4 w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DACD] text-[#635B54]">
                  <th className="py-2 pr-3">Akun</th>
                  <th className="py-2 pr-3 text-right">Debit</th>
                  <th className="py-2 text-right">Kredit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE5D8]">
                {decisionData.journalEntry.lines.map((line) => (
                  <tr key={line.account}>
                    <td className="py-2.5 pr-3 text-[#1F1A17]">{line.account}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#1F1A17]">
                      {line.debit > 0 ? formatRupiah(line.debit) : '-'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#1F1A17]">
                      {line.credit > 0 ? formatRupiah(line.credit) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {decisionData?.webhookReceipt && (
          <div className="rk-card rounded-2xl bg-[#FAF7F1] p-5">
            <h2 className="text-sm font-semibold text-[#1F1A17]">Tanda Terima Pengiriman Tiket</h2>
            <p className="mt-0.5 text-xs text-[#635B54]">
              Bukti eksekusi sistem keluar setelah Anda menekan Setujui.
            </p>
            <div className="mt-3 space-y-2.5 rounded-xl border border-[#E2DACD] bg-white p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#635B54]">Nomor Tanda Terima</span>
                <span className="font-mono font-semibold text-[#1F1A17]">
                  {String(decisionData.webhookReceipt.receiptId ?? '-')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#635B54]">Status Pengiriman</span>
                <span className="font-semibold text-[#1E6B45]">Berhasil Terkirim</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onStartNewAudit}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#9A3412]"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Mulai Audit Baru</span>
        </button>
        <button
          type="button"
          onClick={onOpenTrace}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#DDD5C7] bg-white px-4 py-2 text-xs font-semibold text-[#1F1A17] hover:bg-[#FAF7F1]"
        >
          <GitBranch className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Lihat Ringkasan Agen</span>
        </button>
      </div>
    </div>
  );
}
