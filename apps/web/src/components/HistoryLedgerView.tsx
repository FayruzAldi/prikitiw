'use client';

import React, { useEffect, useState } from 'react';
import { FileDown } from 'lucide-react';

interface DisputeItem {
  ticketId: string;
  orderId: string;
  type: string;
  claimAmount: number;
  physicalVerificationNote?: string;
  committedAt: string;
}

interface PdfItem {
  ticketId: string;
  fileName: string;
  byteLength: number;
  createdAt: string;
  downloadUrl: string;
}

interface JournalItem {
  journalId: string;
  ticketId: string;
  totalDebit: number;
  totalCredit: number;
  postedBy: string;
  postedAt: string;
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function HistoryLedgerView() {
  const [pdfs, setPdfs] = useState<PdfItem[]>([]);
  const [journals, setJournals] = useState<JournalItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/disputes?page=1&limit=50')
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const data = json.data ?? json;
        setPdfs(data.pdfs ?? []);
        setJournals(data.journals ?? []);
        setDisputes(data.items ?? []);
      })
      .catch(() => {})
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1F1A17]">
          Riwayat Klaim &amp; Arsip Surat Banding
        </h1>
        <p className="mt-1 text-sm text-[#635B54]">
          Unduh ulang PDF Paket Bukti Banding dan periksa jurnal penyesuaian yang telah disetujui.
        </p>
      </div>

      {pdfs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E4DFD5] bg-[#F4F1EA]/50 p-8 text-center">
          <p className="text-sm font-medium text-[#1F1A17]">Belum ada surat banding yang diterbitkan.</p>
          <p className="mt-1 text-xs text-[#635B54]">
            Jalankan audit di menu <strong>Audit Dana</strong> dan setujui pengajuan pada Langkah 2 untuk menerbitkan PDF.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-[#E4DFD5]">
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
                {pdfs.map((pdf) => {
                  const j = journals.find((jr) => jr.ticketId === pdf.ticketId);
                  return (
                    <tr key={pdf.ticketId}>
                      <td className="px-4 py-3 font-mono font-semibold text-[#1F1A17]">
                        {pdf.ticketId}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#635B54]">
                        {j?.journalId ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-[#1F1A17]">{j?.postedBy ?? '-'}</td>
                      <td className="px-4 py-3 font-mono font-semibold tabular-nums text-[#1F1A17]">
                        {j ? formatRupiah(j.totalDebit) : '-'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <a
                          href={pdf.downloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#1E6B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#175536]"
                        >
                          <FileDown className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Unduh PDF</span>
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {disputes.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold text-[#1F1A17]">
                Rincian Pesanan Dikomit ({disputes.length} baris)
              </h2>
              <div className="overflow-x-auto rounded-xl border border-[#E4DFD5]">
                <table className="w-full border-collapse text-left text-xs">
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
