'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, FileDown, MessageSquareText } from 'lucide-react';
import { getAnomalyMeta } from '@/lib/anomalyMeta';
import { buildMarketplaceChatDraft } from '@/lib/disputeDraft';
import { loadHistoryEntries, openOrDownloadPdf, type StoredDisputeHistoryEntry } from '@/lib/pdfBlob';
import { DisputePdfIcon } from './icons/RekonIcons';

interface PdfItem {
  ticketId: string;
  fileName: string;
  pdfBase64?: string;
  downloadUrl: string;
  journalId: string;
  postedBy: string;
  totalDebit: number;
  storeName?: string;
  auditPeriod?: string;
  chatDraft?: string;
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
  const [expandedDraftTicket, setExpandedDraftTicket] = useState<string | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);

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
          storeName?: string;
          auditPeriod?: string;
          approver?: string;
          totalClaimRp?: number;
          chatDraft?: string;
        }>;
        const serverJournals = (data.journals ?? []) as Array<{
          journalId: string;
          ticketId: string;
          totalDebit: number;
          postedBy: string;
        }>;
        const serverDisputes = (data.items ?? []) as DisputeItem[];

        const mergedTickets = new Map<string, PdfItem>();
        for (const sp of serverPdfs) {
          const j = serverJournals.find((jr) => jr.ticketId === sp.ticketId);
          mergedTickets.set(sp.ticketId, {
            ticketId: sp.ticketId,
            fileName: sp.fileName,
            downloadUrl: sp.downloadUrl,
            journalId: j?.journalId ?? '-',
            postedBy: sp.approver ?? j?.postedBy ?? '-',
            totalDebit: sp.totalClaimRp ?? j?.totalDebit ?? 0,
            storeName: sp.storeName,
            auditPeriod: sp.auditPeriod,
            chatDraft: sp.chatDraft,
          });
        }

        for (const loc of localEntries) {
          const existing = mergedTickets.get(loc.ticketId);
          mergedTickets.set(loc.ticketId, {
            ticketId: loc.ticketId,
            fileName: loc.pdfFileName,
            pdfBase64: loc.pdfBase64,
            downloadUrl: loc.pdfDownloadUrl ?? `/api/v1/disputes/${loc.ticketId}/pdf`,
            journalId: existing?.journalId ?? loc.journalEntry?.journalId ?? '-',
            postedBy: existing?.postedBy ?? loc.journalEntry?.postedBy ?? '-',
            totalDebit: existing?.totalDebit || loc.journalEntry?.totalDebit || 0,
            storeName: existing?.storeName ?? loc.storeName,
            auditPeriod: existing?.auditPeriod ?? loc.auditPeriod,
            chatDraft: existing?.chatDraft ?? loc.chatDraft,
          });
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

        const nextTickets = Array.from(mergedTickets.values());
        setTickets(nextTickets);
        setDisputes(serverDisputes.length > 0 ? serverDisputes : localDisputes);
        if (nextTickets.length > 0) {
          setExpandedDraftTicket((prev) => prev ?? nextTickets[0].ticketId);
        }
      })
      .catch(() => {
        if (!active) return;
        const fallbackTickets = localEntries.map((loc) => ({
          ticketId: loc.ticketId,
          fileName: loc.pdfFileName,
          pdfBase64: loc.pdfBase64,
          downloadUrl: loc.pdfDownloadUrl ?? `/api/v1/disputes/${loc.ticketId}/pdf`,
          journalId: loc.journalEntry?.journalId ?? '-',
          postedBy: loc.journalEntry?.postedBy ?? '-',
          totalDebit: loc.journalEntry?.totalDebit ?? 0,
          storeName: loc.storeName,
          auditPeriod: loc.auditPeriod,
          chatDraft: loc.chatDraft,
        }));
        setTickets(fallbackTickets);
        if (fallbackTickets.length > 0) {
          setExpandedDraftTicket((prev) => prev ?? fallbackTickets[0].ticketId);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const totalRecovered = useMemo(
    () => tickets.reduce((sum, item) => sum + (Number(item.totalDebit) || 0), 0),
    [tickets]
  );

  function resolveChatDraft(ticket: PdfItem): string {
    if (ticket.chatDraft) return ticket.chatDraft;
    const ticketCases = disputes.filter((d) => d.ticketId === ticket.ticketId);
    return buildMarketplaceChatDraft({
      ticketId: ticket.ticketId,
      storeName: ticket.storeName,
      auditPeriod: ticket.auditPeriod,
      totalClaimAmount: ticket.totalDebit,
      cases: ticketCases,
    });
  }

  async function handleCopyDraft(ticket: PdfItem) {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(resolveChatDraft(ticket));
      setCopiedTicketId(ticket.ticketId);
      setTimeout(() => setCopiedTicketId((prev) => (prev === ticket.ticketId ? null : prev)), 2500);
    } catch {
      // ignore clipboard errors
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[#E4DDD0]" />
        <div className="h-32 w-full animate-pulse rounded-2xl bg-[#EDE7DC]" />
      </div>
    );
  }

  const activeDraftTicket = tickets.find((t) => t.ticketId === expandedDraftTicket) ?? null;

  return (
    <div className="space-y-6 sm:space-y-7">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1F1A17] sm:text-2xl">
          Riwayat Klaim &amp; Arsip Surat Banding
        </h1>
        <p className="mt-1 text-sm text-[#635B54]">
          Unduh ulang PDF Paket Bukti Banding dan salin draf chat untuk langsung dikirim ke marketplace.
        </p>
      </div>

      {tickets.length === 0 ? (
        <div className="rk-card rounded-2xl p-8 text-center sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF7F1] text-[#C2410C]">
            <DisputePdfIcon className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#1F1A17]">
            Belum ada surat banding yang diterbitkan.
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#635B54]">
            Jalankan audit di menu <strong>Audit Dana</strong> dan setujui pengajuan pada Langkah 2 untuk menerbitkan PDF Paket Bukti Banding dan draf chat Seller Center.
          </p>
        </div>
      ) : (
        <>
          {/* 3-Card Archive KPI Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rk-card rounded-2xl p-4">
              <div className="text-xs text-[#635B54]">Surat Banding Terbit</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#1F1A17]">
                {tickets.length} berkas
              </div>
            </div>
            <div className="rk-card rounded-2xl p-4">
              <div className="text-xs text-[#635B54]">Pesanan Dikomit</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#1F1A17]">
                {disputes.length} pesanan
              </div>
            </div>
            <div className="rk-card rounded-2xl border-t-2 border-t-[#1E6B45] p-4">
              <div className="text-xs text-[#635B54]">Total Nilai Klaim</div>
              <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#1E6B45]">
                {formatRupiah(totalRecovered)}
              </div>
            </div>
          </div>

          {/* Mobile Ticket Cards */}
          <div className="space-y-3 md:hidden">
            {tickets.map((t) => {
              const isOpen = expandedDraftTicket === t.ticketId;
              const isCopied = copiedTicketId === t.ticketId;
              return (
                <div key={`mob-t-${t.ticketId}`} className="rk-card space-y-3 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-[#1F1A17]">
                        {t.ticketId}
                      </div>
                      <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#C2410C]">
                        {t.totalDebit > 0 ? formatRupiah(t.totalDebit) : '-'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#635B54]">
                        {t.storeName ? `${t.storeName} • ` : ''}
                        {t.postedBy}
                      </div>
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
                      className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#1E6B45] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <FileDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>PDF</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 border-t border-[#ECE5D8] pt-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedDraftTicket(isOpen ? null : t.ticketId)}
                      className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#DDD5C7] bg-[#FAF7F1] px-3 py-1.5 text-xs font-medium text-[#1F1A17]"
                    >
                      <MessageSquareText className="h-3.5 w-3.5 text-[#C2410C]" strokeWidth={1.75} />
                      <span>{isOpen ? 'Tutup Draf Chat' : 'Lihat Draf Chat'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyDraft(t)}
                      className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#C2410C] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Ticket Table */}
          <div className="rk-card hidden overflow-x-auto rounded-2xl md:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DACD] bg-[#FAF7F1] text-[11px] font-semibold text-[#635B54]">
                  <th className="px-4 py-3.5">Nomor Tiket</th>
                  <th className="px-4 py-3.5">Jurnal</th>
                  <th className="px-4 py-3.5">Pemeriksa</th>
                  <th className="px-4 py-3.5">Total Klaim</th>
                  <th className="px-4 py-3.5 text-right">Draf Chat &amp; PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE5D8] bg-white">
                {tickets.map((t) => {
                  const isOpen = expandedDraftTicket === t.ticketId;
                  const isCopied = copiedTicketId === t.ticketId;
                  return (
                    <tr key={t.ticketId} className="hover:bg-[#FAF7F1]/60">
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#1F1A17]">
                        <div>{t.ticketId}</div>
                        {t.storeName && (
                          <div className="mt-0.5 font-sans text-[11px] font-normal text-[#635B54]">
                            {t.storeName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#635B54]">{t.journalId}</td>
                      <td className="px-4 py-3.5 text-[#1F1A17]">{t.postedBy}</td>
                      <td className="px-4 py-3.5 font-mono font-semibold tabular-nums text-[#1F1A17]">
                        {t.totalDebit > 0 ? formatRupiah(t.totalDebit) : '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedDraftTicket(isOpen ? null : t.ticketId)}
                            className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                              isOpen
                                ? 'border-[#C2410C] bg-[#FCEEE9] text-[#A83609]'
                                : 'border-[#DDD5C7] bg-[#FAF7F1] text-[#1F1A17] hover:bg-white'
                            }`}
                          >
                            <MessageSquareText className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>{isOpen ? 'Tutup Draf' : 'Draf Chat'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyDraft(t)}
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD5C7] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1A17] hover:border-[#C2410C] hover:text-[#C2410C]"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#1E6B45]" strokeWidth={2} />
                                <span className="text-[#1E6B45]">Tersalin!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                                <span>Salin</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              openOrDownloadPdf({
                                pdfBase64: t.pdfBase64,
                                pdfFileName: t.fileName,
                                fallbackUrl: t.downloadUrl,
                              })
                            }
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#1E6B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#175536]"
                          >
                            <FileDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Unduh PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Active Ticket Marketplace Chat Draft Panel */}
          {activeDraftTicket && (
            <div className="rk-card rounded-2xl border-l-4 border-l-[#C2410C] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#C2410C]">
                    Siap Kirim ke Live Chat Marketplace • {activeDraftTicket.ticketId}
                  </div>
                  <h2 className="mt-0.5 text-sm font-semibold text-[#1F1A17]">
                    Draf Chat ke Seller Center
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyDraft(activeDraftTicket)}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412]"
                >
                  {copiedTicketId === activeDraftTicket.ticketId ? (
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

              <pre className="mt-3 overflow-x-auto rounded-xl border border-[#E2DACD] bg-[#FAF7F1] p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-[#1F1A17]">
                {resolveChatDraft(activeDraftTicket)}
              </pre>
            </div>
          )}

          {disputes.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#1F1A17]">
                Rincian Pesanan Dikomit ({disputes.length} pesanan)
              </h2>

              {/* Mobile Dispute Cards (< md) */}
              <div className="space-y-2.5 md:hidden">
                {disputes.map((d, idx) => {
                  const meta = getAnomalyMeta(d.type);
                  return (
                    <div
                      key={`mob-d-${d.ticketId}-${d.orderId}-${idx}`}
                      className="rk-card rounded-2xl p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#1F1A17]">
                          {d.orderId}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#C2410C]">
                          {formatRupiah(d.claimAmount)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${meta.pillClass}`}
                        >
                          <meta.Icon className="h-3 w-3" />
                          <span>{meta.label}</span>
                        </span>
                        <span className="font-mono text-[10px] text-[#635B54]">{d.ticketId}</span>
                      </div>
                      {d.physicalVerificationNote && (
                        <div className="mt-2 text-[11px] text-[#635B54]">
                          Catatan gudang: {d.physicalVerificationNote}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop Dispute Table (md+) */}
              <div className="rk-card hidden overflow-x-auto rounded-2xl md:block">
                <table className="w-full min-w-[580px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2DACD] bg-[#FAF7F1] text-[11px] font-semibold text-[#635B54]">
                      <th className="px-4 py-3">Tiket</th>
                      <th className="px-4 py-3">Nomor Pesanan</th>
                      <th className="px-4 py-3">Jenis Selisih</th>
                      <th className="px-4 py-3">Nominal</th>
                      <th className="px-4 py-3">Catatan Gudang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE5D8] bg-white">
                    {disputes.map((d, idx) => {
                      const meta = getAnomalyMeta(d.type);
                      return (
                        <tr
                          key={`${d.ticketId}-${d.orderId}-${idx}`}
                          className="hover:bg-[#FAF7F1]/60"
                        >
                          <td className="px-4 py-3 font-mono text-[#635B54]">{d.ticketId}</td>
                          <td className="px-4 py-3 font-mono font-semibold text-[#1F1A17]">
                            {d.orderId}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${meta.pillClass}`}
                            >
                              <meta.Icon className="h-3.5 w-3.5 shrink-0" />
                              <span>{meta.label}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono font-medium tabular-nums text-[#1F1A17]">
                            {formatRupiah(d.claimAmount)}
                          </td>
                          <td className="px-4 py-3 text-[#635B54]">
                            {d.physicalVerificationNote || '-'}
                          </td>
                        </tr>
                      );
                    })}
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
