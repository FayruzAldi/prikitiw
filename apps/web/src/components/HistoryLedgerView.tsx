'use client';

import React, { useEffect, useState } from 'react';
import { FileDown } from 'lucide-react';
import { loadHistoryEntries, openOrDownloadPdf, type StoredDisputeHistoryEntry } from '@/lib/pdfBlob';

interface PdfItem {
  ticketId: string;
  fileName: string;
  pdfBase64?: string;
  downloadUrl: string;
  journalId: string;
  postedBy: string;
  totalDebit: number;
}

interface DisputeItem {
  ticketId: string;
  orderId: string;
  type: string;
  claimAmount: number;
  physicalVerificationNote?: string;
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function HistoryLedgerView() {
  const [tickets, setTickets] = useState<PdfItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const localEntries: StoredDisputeHistoryEntry[] = loadHistoryEntries();

    fetch('/api/v1/disputes?page=1&limit=50')
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const data = json.data ?? json;
        const serverPdfs = (data.pdfs ?? []) as Array<{
          ticketId: string;
          fileName: string;
          downloadUrl: string;
        }>;
        const serverJournals = (data.journals ?? []) as Array<{
          journalId: string;
          ticketId: string;
          totalDebit: number;
          postedBy: string;
        }>;
        const serverDisputes = (data.items ?? []) as DisputeItem[];

        const mergedTickets = new Map<string, PdfItem>();
        for (const loc of localEntries) {
          mergedTickets.set(loc.ticketId, {
            ticketId: loc.ticketId,
            fileName: loc.pdfFileName,
            pdfBase64: loc.pdfBase64,
            downloadUrl: loc.pdfDownloadUrl ?? `/api/v1/disputes/${loc.ticketId}/pdf`,
            journalId: loc.journalEntry?.journalId ?? '-',
            postedBy: loc.journalEntry?.postedBy ?? '-',
            totalDebit: loc.journalEntry?.totalDebit ?? 0,
          });
        }
        for (const sp of serverPdfs) {
          if (!mergedTickets.has(sp.ticketId)) {
            const j = serverJournals.find((jr) => jr.ticketId === sp.ticketId);
            mergedTickets.set(sp.ticketId, {
              ticketId: sp.ticketId,
              fileName: sp.fileName,
              downloadUrl: sp.downloadUrl,
              journalId: j?.journalId ?? '-',
              postedBy: j?.postedBy ?? '-',
              totalDebit: j?.totalDebit ?? 0,
            });
          }
        }

        const localDisputes: DisputeItem[] = localEntries.flatMap((loc) =>
          (loc.committedCases ?? []).map((c) => ({
            ticketId: loc.ticketId,
            orderId: c.orderId,
            type: c.type,
            claimAmount: c.claimAmount,
            physicalVerificationNote: c.physicalVerificationNote,
          }))
        );

        setTickets(Array.from(mergedTickets.values()));
        setDisputes(localDisputes.length > 0 ? localDisputes : serverDisputes);
      })
      .catch(() => {
        if (!active) return;
        setTickets(
          localEntries.map((loc) => ({
            ticketId: loc.ticketId,
            fileName: loc.pdfFileName,
            pdfBase64: loc.pdfBase64,
            downloadUrl: loc.pdfDownloadUrl ?? `/api/v1/disputes/${loc.ticketId}/pdf`,
            journalId: loc.journalEntry?.journalId ?? '-',
            postedBy: loc.journalEntry?.postedBy ?? '-',
            totalDebit: loc.journalEntry?.totalDebit ?? 0,
          }))
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-48 animate-pulse rounded bg-[#ECE7DD]" />
        <div className="h-32 w-full animate-pulse rounded-xl bg-[#F4F1EA]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1F1A17] sm:text-2xl">
          Riwayat Klaim &amp; Arsip Surat Banding
        </h1>
        <p className="mt-1 text-sm text-[#635B54]">
          Unduh ulang PDF Paket Bukti Banding dan periksa jurnal penyesuaian yang telah disetujui.
        </p>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E4DFD5] bg-[#F4F1EA]/50 p-8 text-center">
          <p className="text-sm font-medium text-[#1F1A17]">
            Belum ada surat banding yang diterbitkan.
          </p>
          <p className="mt-1 text-xs text-[#635B54]">
            Jalankan audit di menu <strong>Audit Dana</strong> dan setujui pengajuan pada Langkah 2 untuk menerbitkan PDF.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Ticket Cards */}
          <div className="space-y-3 md:hidden">
            {tickets.map((t) => (
              <div
                key={`mob-t-${t.ticketId}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E4DFD5] bg-white p-4"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-[#1F1A17]">{t.ticketId}</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#C2410C]">
                    {t.totalDebit > 0 ? formatRupiah(t.totalDebit) : '-'}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#635B54]">{t.postedBy}</div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openOrDownloadPdf({
                      pdfBase64: t.pdfBase64,
                      pdfFileName: t.fileName,
                      fallbackUrl: t.downloadUrl,
                    })
                  }
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#1E6B45] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <FileDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>PDF</span>
                </button>
              </div>
            ))}
          </div>

          {/* Desktop Ticket Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-[#E4DFD5] md:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4DFD5] bg-[#F4F1EA] text-[11px] font-semibold text-[#635B54]">
                  <th className="px-4 py-3">Nomor Tiket</th>
                  <th className="px-4 py-3">Jurnal</th>
                  <th className="px-4 py-3">Pemeriksa</th>
                  <th className="px-4 py-3">Total Klaim</th>
                  <th className="px-4 py-3 text-right">Berkas PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD5] bg-white">
                {tickets.map((t) => (
                  <tr key={t.ticketId}>
                    <td className="px-4 py-3 font-mono font-semibold text-[#1F1A17]">
                      {t.ticketId}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#635B54]">{t.journalId}</td>
                    <td className="px-4 py-3 text-[#1F1A17]">{t.postedBy}</td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums text-[#1F1A17]">
                      {t.totalDebit > 0 ? formatRupiah(t.totalDebit) : '-'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          openOrDownloadPdf({
                            pdfBase64: t.pdfBase64,
                            pdfFileName: t.fileName,
                            fallbackUrl: t.downloadUrl,
                          })
                        }
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md bg-[#1E6B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#175536]"
                      >
                        <FileDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Unduh PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {disputes.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-[#1F1A17]">
                Rincian Pesanan Dikomit ({disputes.length} baris)
              </h2>
              <div className="overflow-x-auto rounded-xl border border-[#E4DFD5]">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E4DFD5] bg-[#F4F1EA] text-[11px] font-semibold text-[#635B54]">
                      <th className="px-4 py-2.5">Tiket</th>
                      <th className="px-4 py-2.5">Order ID</th>
                      <th className="px-4 py-2.5">Jenis</th>
                      <th className="px-4 py-2.5">Nominal</th>
                      <th className="px-4 py-2.5">Catatan Gudang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DFD5] bg-white">
                    {disputes.map((d, idx) => (
                      <tr key={`${d.ticketId}-${d.orderId}-${idx}`}>
                        <td className="px-4 py-2.5 font-mono text-[#635B54]">{d.ticketId}</td>
                        <td className="px-4 py-2.5 font-mono font-medium text-[#1F1A17]">
                          {d.orderId}
                        </td>
                        <td className="px-4 py-2.5 text-[#1F1A17]">{d.type}</td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-[#1F1A17]">
                          {formatRupiah(d.claimAmount)}
                        </td>
                        <td className="px-4 py-2.5 text-[#635B54]">
                          {d.physicalVerificationNote || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
