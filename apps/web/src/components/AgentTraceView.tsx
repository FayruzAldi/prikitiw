'use client';

import React from 'react';
import { CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';
import type { AgentRun } from '@prikitiw/agent-core';

interface AgentTraceViewProps {
  run: AgentRun | null;
}

const STEP_BUSINESS_SUMMARY: Record<string, { label: string; desc: string }> = {
  parse_and_map_csv: {
    label: 'Membaca & Menyamakan 2 Laporan CSV',
    desc: 'Mengenali kolom Laporan Pesanan dan Laporan Penghasilan secara otomatis.',
  },
  reconcile_orders_and_settlement: {
    label: 'Mencocokkan Nominal & Berat Ongkir',
    desc: 'Menghitung selisih ongkir, potongan admin, pencairan tertahan, dan retur secara deterministik.',
  },
  prioritize_sla_disputes: {
    label: 'Mengurutkan Batas Waktu Klaim (SLA)',
    desc: 'Memprioritaskan pesanan dengan sisa waktu banding paling mendesak (7–14 hari).',
  },
  generate_dispute_package: {
    label: 'Menyiapkan Draf Surat Banding & Jurnal',
    desc: 'Menyusun daftar klaim dan draf pembukuan sebelum diperiksa oleh Anda.',
  },
  commit_dispute_and_journal: {
    label: 'Konfirmasi Manusia & Penerbitan PDF',
    desc: 'Menunggu Anda memeriksa fisik retur di gudang, lalu menerbitkan PDF dan jurnal resmi.',
  },
};

function getStatusBadge(status: string, skipped?: boolean) {
  if (skipped) {
    return { text: 'Dilewati (0 Selisih)', cls: 'bg-[#E8F3ED] text-[#1E6B45]' };
  }
  switch (status) {
    case 'COMPLETED':
      return { text: 'Selesai', cls: 'bg-[#E8F3ED] text-[#1E6B45]' };
    case 'AWAITING_APPROVAL':
      return { text: 'Menunggu Konfirmasi Anda', cls: 'bg-[#FAF0DC] text-[#9A6310]' };
    case 'REJECTED':
      return { text: 'Dibatalkan', cls: 'bg-[#FCEEE9] text-[#C2410C]' };
    default:
      return { text: 'Menunggu', cls: 'bg-[#ECE7DD] text-[#635B54]' };
  }
}

export default function AgentTraceView({ run }: AgentTraceViewProps) {
  if (!run) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold tracking-tight text-[#1F1A17] sm:text-2xl">
          Ringkasan Kerja Agen
        </h1>
        <div className="rounded-xl border border-dashed border-[#E4DFD5] bg-[#F4F1EA]/50 p-6 text-center sm:p-8">
          <p className="text-sm font-medium text-[#1F1A17]">
            Belum ada pemeriksaan laporan yang dijalankan.
          </p>
          <p className="mt-1 text-xs text-[#635B54]">
            Mulai audit di menu <strong>Audit Dana</strong> untuk melihat tahapan kerja agen secara ringkas.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1F1A17] sm:text-2xl">
          Ringkasan Kerja Agen
        </h1>
        <p className="mt-1 text-sm text-[#635B54]">
          {String(run.context?.storeName ?? 'Toko Anda')} • Periode{' '}
          {String(run.context?.auditPeriod ?? '-')}
        </p>
      </div>

      <div className="divide-y divide-[#E4DFD5] rounded-xl border border-[#E4DFD5] bg-white">
        {run.steps.map((step, idx) => {
          const meta = STEP_BUSINESS_SUMMARY[step.toolName];
          const isSkipped = Boolean(
            (step.output as { skipped?: boolean } | null)?.skipped
          );
          const badge = getStatusBadge(step.status, isSkipped);

          return (
            <div
              key={step.id}
              className="flex flex-col gap-2.5 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                {step.status === 'COMPLETED' && (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B45]"
                    strokeWidth={1.5}
                  />
                )}
                {step.status === 'AWAITING_APPROVAL' && (
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6310]"
                    strokeWidth={1.5}
                  />
                )}
                {step.status === 'REJECTED' && (
                  <XCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]"
                    strokeWidth={1.5}
                  />
                )}
                {(step.status === 'PENDING' || step.status === 'RUNNING') && (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#635B54]" strokeWidth={1.5} />
                )}

                <div>
                  <div className="text-sm font-medium text-[#1F1A17]">
                    {idx + 1}. {meta?.label ?? step.title}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#635B54]">
                    {meta?.desc ?? step.rationale}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 self-start rounded-full px-2.5 py-1 text-[11px] font-semibold sm:self-center ${badge.cls}`}
              >
                {badge.text}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
