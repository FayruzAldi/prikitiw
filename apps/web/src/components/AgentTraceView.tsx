'use client';

import React from 'react';
import type { AgentRun } from '@prikitiw/agent-core';
import Badge from './ui/Badge';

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
    desc: 'Menghitung selisih ongkir, potongan biaya, pencairan tertahan, dan retur secara deterministik.',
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
    return {
      text: 'Dilewati (0 Selisih)',
      variant: 'success' as const,
    };
  }
  switch (status) {
    case 'COMPLETED':
      return {
        text: 'Selesai',
        variant: 'success' as const,
      };
    case 'AWAITING_APPROVAL':
      return {
        text: 'Menunggu Konfirmasi Anda',
        variant: 'warning' as const,
      };
    case 'REJECTED':
      return {
        text: 'Dibatalkan',
        variant: 'danger' as const,
      };
    default:
      return {
        text: 'Menunggu',
        variant: 'neutral' as const,
      };
  }
}

export default function AgentTraceView({ run }: AgentTraceViewProps) {
  if (!run) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold tracking-tight text-secondary-400 sm:text-2xl">
          Ringkasan Kerja Agen
        </h1>
        <div className="w-full rounded-lg border border-primary-500 bg-primary-100 p-5 sm:p-6">
          <p className="text-l font-bold text-secondary-400">
            Belum ada pemeriksaan laporan yang dijalankan.
          </p>
          <p className="mt-1 text-sm leading-5 text-neutral-400">
            Mulai audit di menu{' '}
            Audit Dana
            untuk melihat tahapan kerja agen secara ringkas dari pembacaan CSV hingga
            konfirmasi Anda.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-secondary-400 sm:text-2xl">
          Ringkasan Kerja Agen
        </h1>
        <p className="mt-1 text-sm text-secondary-400">
          {String(run.context?.storeName ?? 'Toko Anda')} • Periode{' '}
          {String(run.context?.auditPeriod ?? '-')}
        </p>
      </div>

      <div className="flex flex-col gap-[17px] rounded-lg border border-primary-500 bg-primary-100 px-4 py-3">
        {run.steps.map((step, idx) => {
          const meta = STEP_BUSINESS_SUMMARY[step.toolName];
          const isSkipped = Boolean(
            (step.output as { skipped?: boolean } | null)?.skipped
          );
          const badge = getStatusBadge(step.status, isSkipped);

          return (
            <div
              key={step.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="text-sm font-semibold text-secondary-400">
                  {idx + 1}. {meta?.label ?? step.title}
                </div>
                <p className="mt-0.5 text-sm leading-5 text-neutral-400">
                  {meta?.desc ?? step.rationale}
                </p>
              </div>

              <Badge variant={badge.variant} className="shrink-0 self-start sm:self-center">
                {badge.text}
              </Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}