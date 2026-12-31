'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, FileDown, MessageSquareText } from 'lucide-react';
import { getAnomalyMeta } from '@/lib/anomalyMeta';
import { buildMarketplaceChatDraft } from '@/lib/disputeDraft';
import {
  loadHistoryEntries,
  openOrDownloadPdf,
  type StoredDisputeHistoryEntry,
} from '@/lib/pdfBlob';
import { DisputePdfIcon } from './icons/RekonIcons';
import Badge from './ui/Badge';
import Button from './ui/Button';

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

function getBadgeVariant(type: string): 'warning' | 'danger' | 'success' | 'neutral' {
  const key = type.toUpperCase();
  if (key.includes('RETURN') || key.includes('RETUR')) return 'warning';
  if (key.includes('SHIPPING') || key.includes('ONGKIR')) return 'danger';
  if (key.includes('FEE') || key.includes('BIAYA') || key.includes('OVERCHARGE')) {
    return 'success';
  }
  return 'neutral';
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
      setTimeout(
        () => setCopiedTicketId((prev) => (prev === ticket.ticketId ? null : prev)),
        2500
      );
    } catch {
      // ignore clipboard errors
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-neutral-100" />
        <div className="h-32 w-full animate-pulse rounded-lg bg-neutral-100" />
      </div>
    );
  }

  const activeDraftTicket = tickets.find((t) => t.ticketId === expandedDraftTicket) ?? null;

  return (
    <div className="space-y-6 pb-8 sm:space-y-7">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-secondary-400 sm:text-2xl">
          Riwayat Klaim &amp; Arsip Surat Banding
        </h1>
        <p className="mt-1 text-sm text-neutral-400">
          Unduh ulang PDF Paket Bukti Banding dan salin draf chat untuk langsung dikirim ke
          marketplace.
        </p>
      </div>

      {tickets.length === 0 ? (
        <div className="rk-card rounded-lg p-8 text-center sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100 text-secondary-400">
            <DisputePdfIcon className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-secondary-400">
            Belum ada surat banding yang diterbitkan.
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-neutral-400">
            Jalankan audit di menu <strong>Audit Dana</strong> dan setujui pengajuan pada
            Langkah 2 untuk menerbitkan PDF Paket Bukti Banding dan draf chat Seller Center.
          </p>
        </div>
      ) : (
        <>
          {/* 3-Card Archive KPI Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rk-card rounded-lg p-4">
              <div className="text-xs text-neutral-400">Surat Banding Terbit</div>
              <div className="mt-1 font-sans text-xl font-bold tabular-nums text-secondary-400">
                {tickets.length} Berkas
              </div>
            </div>
            <div className="rk-card rounded-lg p-4">
              <div className="text-xs text-neutral-400">Pesanan Dikomit</div>
              <div className="mt-1 font-sans text-xl font-bold tabular-nums text-secondary-400">
                {disputes.length} Pesanan
              </div>
            </div>
            <div className="rk-card rounded-lg p-4">
              <div className="text-xs text-neutral-400">Total Nilai Klaim</div>
              <div className="mt-1 font-sans text-xl font-bold tabular-nums text-semantic-success">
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
                <div
                  key={`mob-t-${t.ticketId}`}
                  className="rk-card space-y-3 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-sans text-xs font-semibold tabular-nums text-secondary-400">
                        {t.ticketId}
                      </div>
                      <div className="mt-0.5 font-sans text-sm font-bold tabular-nums text-secondary-400">
                        {t.totalDebit > 0 ? formatRupiah(t.totalDebit) : '-'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-neutral-400">
                        {t.storeName ? `${t.storeName} • ` : ''}
                        {t.postedBy}
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      size="xs"
                      className="shrink-0"
                      onClick={() =>
                        openOrDownloadPdf({
                          pdfBase64: t.pdfBase64,
                          pdfFileName: t.fileName,
                          fallbackUrl: t.downloadUrl,
                        })
                      }
                    >
                      <FileDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>PDF</span>
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 border-t border-neutral-100 pt-2.5">
                    <Button
                      type="button"
                      variant={isOpen ? 'secondary' : 'outline'}
                      size="xs"
                      className="flex-1"
                      onClick={() => setExpandedDraftTicket(isOpen ? null : t.ticketId)}
                    >
                      <MessageSquareText className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{isOpen ? 'Tutup Draf Chat' : 'Lihat Draf Chat'}</span>
                    </Button>

                    <Button
                      type="button"
                      variant="primary"
                      size="xs"
                      className="shrink-0"
                      onClick={() => handleCopyDraft(t)}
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
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Ticket Table (Reuse Table Style) */}
          <div className="hidden overflow-x-auto rounded-lg border border-primary-500 bg-neutral-50 md:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-primary-500 bg-primary-100 text-xs font-semibold text-secondary-400">
                  <th className="px-4 py-3">Nomor Tiket</th>
                  <th className="px-4 py-3">Jurnal</th>
                  <th className="px-4 py-3">Pemeriksa</th>
                  <th className="px-4 py-3">Total Klaim</th>
                  <th className="px-4 py-3 text-right">Draf Chat &amp; PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-200 bg-neutral-50">
                {tickets.map((t) => {
                  const isOpen = expandedDraftTicket === t.ticketId;
                  const isCopied = copiedTicketId === t.ticketId;
                  return (
                    <tr key={t.ticketId} className="hover:bg-primary-100/40">
                      <td className="px-4 py-3.5 font-sans font-semibold tabular-nums text-secondary-400">
                        <div>{t.ticketId}</div>
                        {t.storeName && (
                          <div className="mt-0.5 text-[11px] font-normal text-neutral-400">
                            {t.storeName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-sans tabular-nums text-neutral-400">
                        {t.journalId}
                      </td>
                      <td className="px-4 py-3.5 text-secondary-400">{t.postedBy}</td>
                      <td className="px-4 py-3.5 font-sans font-semibold tabular-nums text-secondary-400">
                        {t.totalDebit > 0 ? formatRupiah(t.totalDebit) : '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant={isOpen ? 'secondary' : 'outline'}
                            size="xs"
                            onClick={() => setExpandedDraftTicket(isOpen ? null : t.ticketId)}
                          >
                            <MessageSquareText className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>{isOpen ? 'Tutup Draf' : 'Draf Chat'}</span>
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => handleCopyDraft(t)}
                          >
                            {isCopied ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-semantic-success"
                                  strokeWidth={2}
                                />
                                <span className="text-semantic-success">Tersalin!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                                <span>Salin</span>
                              </>
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant="primary"
                            size="xs"
                            onClick={() =>
                              openOrDownloadPdf({
                                pdfBase64: t.pdfBase64,
                                pdfFileName: t.fileName,
                                fallbackUrl: t.downloadUrl,
                              })
                            }
                          >
                            <FileDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Unduh PDF</span>
                          </Button>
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
                  onClick={() => handleCopyDraft(activeDraftTicket)}
                >
                  {copiedTicketId === activeDraftTicket.ticketId ? (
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
                {resolveChatDraft(activeDraftTicket)}
              </pre>
            </div>
          )}

          {disputes.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-secondary-400">
                Rincian Pesanan Dikomit ({disputes.length} pesanan)
              </h2>

              {/* Mobile Dispute Cards (< md) */}
              <div className="space-y-2.5 md:hidden">
                {disputes.map((d, idx) => {
                  const meta = getAnomalyMeta(d.type);
                  return (
                    <div
                      key={`mob-d-${d.ticketId}-${d.orderId}-${idx}`}
                      className="rk-card rounded-lg p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans text-xs font-semibold tabular-nums text-secondary-400">
                          {d.orderId}
                        </span>
                        <span className="font-sans text-xs font-bold tabular-nums text-secondary-400">
                          {formatRupiah(d.claimAmount)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <Badge variant={getBadgeVariant(d.type)}>{meta.label}</Badge>
                        <span className="font-sans text-[10px] tabular-nums text-neutral-400">
                          {d.ticketId}
                        </span>
                      </div>
                      {d.physicalVerificationNote && (
                        <div className="mt-2 text-[11px] text-neutral-400">
                          Catatan gudang: {d.physicalVerificationNote}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop Dispute Table (md+ — Reuse Table Style) */}
              <div className="hidden overflow-x-auto rounded-lg border border-primary-500 bg-neutral-50 md:block">
                <table className="w-full min-w-[580px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-primary-500 bg-primary-100 text-xs font-semibold text-secondary-400">
                      <th className="px-4 py-3">Tiket</th>
                      <th className="px-4 py-3">Nomor Pesanan</th>
                      <th className="px-4 py-3">Jenis Selisih</th>
                      <th className="px-4 py-3">Nominal</th>
                      <th className="px-4 py-3">Catatan Gudang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-200 bg-neutral-50">
                    {disputes.map((d, idx) => {
                      const meta = getAnomalyMeta(d.type);
                      return (
                        <tr
                          key={`${d.ticketId}-${d.orderId}-${idx}`}
                          className="hover:bg-primary-100/40"
                        >
                          <td className="px-4 py-3.5 font-sans tabular-nums text-neutral-400">
                            {d.ticketId}
                          </td>
                          <td className="px-4 py-3.5 font-sans font-semibold tabular-nums text-secondary-400">
                            {d.orderId}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge variant={getBadgeVariant(d.type)}>{meta.label}</Badge>
                          </td>
                          <td className="px-4 py-3.5 font-sans font-medium tabular-nums text-secondary-400">
                            {formatRupiah(d.claimAmount)}
                          </td>
                          <td className="px-4 py-3.5 text-neutral-400">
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