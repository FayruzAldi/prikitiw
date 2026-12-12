'use client';

import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileSpreadsheet, Play, Upload } from 'lucide-react';
import {
  FeeCutIcon,
  PendingPayoutIcon,
  ReturnBoxCheckIcon,
  ShippingScaleIcon,
} from './icons/RekonIcons';

export interface PresetOption {
  id: 'sample-w49' | 'quick-25' | 'tiktok-en' | 'clean-10';
  label: string;
  subtitle: string;
  storeName: string;
  auditPeriod: string;
  expectedOrders: number;
  expectedAnomalies: number;
}

interface StepUploadProps {
  presets: PresetOption[];
  storeName: string;
  auditPeriod: string;
  actorName: string;
  orderCsvText: string;
  settlementCsvText: string;
  isLoading: boolean;
  loadingLabel: string;
  onChangeStoreName: (val: string) => void;
  onChangeAuditPeriod: (val: string) => void;
  onChangeActorName: (val: string) => void;
  onOrderCsvUpload: (text: string, filename: string) => void;
  onSettlementCsvUpload: (text: string, filename: string) => void;
  orderFileName: string;
  settlementFileName: string;
  onRunCustom: () => void;
  onRunPreset: (presetId: PresetOption['id']) => void;
}

const AUDIT_CAPABILITIES = [
  {
    title: 'Retur Hilang',
    desc: 'Tandai paket retur yang tak kunjung sampai rak gudang.',
    Icon: ReturnBoxCheckIcon,
    badgeClass: 'bg-[#FAF0DC] text-[#855209]',
  },
  {
    title: 'Selisih Ongkir',
    desc: 'Deteksi tagihan berat volumetrik kurir yang berlebih.',
    Icon: ShippingScaleIcon,
    badgeClass: 'bg-[#FCEEE9] text-[#A83609]',
  },
  {
    title: 'Dana Belum Cair',
    desc: 'Tangkap pesanan selesai yang pencairannya tertahan.',
    Icon: PendingPayoutIcon,
    badgeClass: 'bg-[#ECE7DD] text-[#1F1A17]',
  },
  {
    title: 'Potongan Biaya',
    desc: 'Periksa komisi atau biaya admin di luar batas wajar.',
    Icon: FeeCutIcon,
    badgeClass: 'bg-[#E8F3ED] text-[#1A5B3B]',
  },
];

function countCsvRows(csv: string): number {
  if (!csv) return 0;
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return Math.max(0, lines.length - 1);
}

export default function StepUpload({
  presets,
  storeName,
  auditPeriod,
  actorName,
  orderCsvText,
  settlementCsvText,
  isLoading,
  loadingLabel,
  onChangeStoreName,
  onChangeAuditPeriod,
  onChangeActorName,
  onOrderCsvUpload,
  onSettlementCsvUpload,
  orderFileName,
  settlementFileName,
  onRunCustom,
  onRunPreset,
}: StepUploadProps) {
  const [dragTarget, setDragTarget] = useState<'order' | 'settlement' | null>(null);

  function loadFileObject(file: File | undefined, cb: (content: string, name: string) => void) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      cb(typeof reader.result === 'string' ? reader.result : '', file.name);
    };
    reader.readAsText(file);
  }

  function handleFileInput(
    e: React.ChangeEvent<HTMLInputElement>,
    cb: (content: string, name: string) => void
  ) {
    loadFileObject(e.target.files?.[0], cb);
  }

  function handleDrop(
    e: React.DragEvent<HTMLLabelElement>,
    target: 'order' | 'settlement',
    cb: (content: string, name: string) => void
  ) {
    e.preventDefault();
    setDragTarget((prev) => (prev === target ? null : prev));
    loadFileObject(e.dataTransfer.files?.[0], cb);
  }

  const orderRowCount = countCsvRows(orderCsvText);
  const settlementRowCount = countCsvRows(settlementCsvText);

  return (
    <div className="space-y-6">
      {/* What RekonGuard Audits — 4 Custom Icon Highlights */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {AUDIT_CAPABILITIES.map(({ title, desc, Icon, badgeClass }) => (
          <div
            key={title}
            className="rk-card flex items-start gap-3 rounded-2xl p-3.5 sm:p-4"
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${badgeClass}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1F1A17]">{title}</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#635B54]">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Main 2-CSV Upload Card */}
        <div className="rk-card rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#1F1A17] sm:text-2xl">
              Periksa Selisih Dana Toko Anda
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#635B54]">
              Unggah 2 file CSV dari Seller Center Shopee atau TikTok Shop. Sistem mencocokkan ongkir, potongan biaya, pencairan tertahan, dan retur sebelum batas klaim 7–14 hari habis.
            </p>
          </div>

          <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="store-name" className="block text-xs font-medium text-[#1F1A17]">
                Nama Toko
              </label>
              <input
                id="store-name"
                value={storeName}
                onChange={(e) => onChangeStoreName(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E2DACD] bg-[#FAF7F1]/50 px-3 py-2 text-sm text-[#1F1A17] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="audit-period" className="block text-xs font-medium text-[#1F1A17]">
                Periode Laporan
              </label>
              <input
                id="audit-period"
                value={auditPeriod}
                onChange={(e) => onChangeAuditPeriod(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E2DACD] bg-[#FAF7F1]/50 px-3 py-2 text-sm text-[#1F1A17] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="actor-name" className="block text-xs font-medium text-[#1F1A17]">
                Nama Pemeriksa
              </label>
              <input
                id="actor-name"
                value={actorName}
                onChange={(e) => onChangeActorName(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E2DACD] bg-[#FAF7F1]/50 px-3 py-2 text-sm text-[#1F1A17] focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {/* CSV 1: Order Report */}
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragTarget('order');
              }}
              onDragLeave={() => setDragTarget((prev) => (prev === 'order' ? null : prev))}
              onDrop={(e) => handleDrop(e, 'order', onOrderCsvUpload)}
              className={`flex min-h-[146px] cursor-pointer flex-col justify-between rounded-xl border-2 border-dashed p-4 transition ${
                dragTarget === 'order'
                  ? 'border-[#C2410C] bg-[#FFF8F4]'
                  : orderCsvText
                    ? 'border-[#1E6B45]/50 bg-[#F3F9F5]'
                    : 'border-[#CFC7B9] bg-[#FAF7F1] hover:border-[#C2410C] hover:bg-[#FFF8F4]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#1F1A17]">1. Laporan Pesanan</span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                    orderCsvText
                      ? 'bg-[#E8F3ED] text-[#1E6B45]'
                      : 'bg-white text-[#635B54] shadow-2xs'
                  }`}
                >
                  {orderCsvText ? (
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Upload className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </span>
              </div>

              <div className="my-2 text-xs leading-relaxed text-[#635B54]">
                {orderFileName ? (
                  <div>
                    <div className="truncate font-mono font-semibold text-[#1E6B45]">
                      {orderFileName}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#1E6B45]">
                      {orderRowCount} baris pesanan siap diaudit
                    </div>
                  </div>
                ) : (
                  'Order Report (.csv) — nomor pesanan, nomor resi, berat produk, dan status.'
                )}
              </div>

              <span className="text-xs font-semibold text-[#C2410C]">
                {orderCsvText ? 'Ganti file CSV' : 'Pilih atau seret file CSV'}
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleFileInput(e, onOrderCsvUpload)}
                className="hidden"
              />
            </label>

            {/* CSV 2: Settlement Report */}
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragTarget('settlement');
              }}
              onDragLeave={() => setDragTarget((prev) => (prev === 'settlement' ? null : prev))}
              onDrop={(e) => handleDrop(e, 'settlement', onSettlementCsvUpload)}
              className={`flex min-h-[146px] cursor-pointer flex-col justify-between rounded-xl border-2 border-dashed p-4 transition ${
                dragTarget === 'settlement'
                  ? 'border-[#C2410C] bg-[#FFF8F4]'
                  : settlementCsvText
                    ? 'border-[#1E6B45]/50 bg-[#F3F9F5]'
                    : 'border-[#CFC7B9] bg-[#FAF7F1] hover:border-[#C2410C] hover:bg-[#FFF8F4]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#1F1A17]">2. Laporan Penghasilan</span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                    settlementCsvText
                      ? 'bg-[#E8F3ED] text-[#1E6B45]'
                      : 'bg-white text-[#635B54] shadow-2xs'
                  }`}
                >
                  {settlementCsvText ? (
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </span>
              </div>

              <div className="my-2 text-xs leading-relaxed text-[#635B54]">
                {settlementFileName ? (
                  <div>
                    <div className="truncate font-mono font-semibold text-[#1E6B45]">
                      {settlementFileName}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#1E6B45]">
                      {settlementRowCount} baris pencairan siap diaudit
                    </div>
                  </div>
                ) : (
                  'Income / Settlement (.csv) — potongan ongkir aktual, biaya admin, dan dana dilepas.'
                )}
              </div>

              <span className="text-xs font-semibold text-[#C2410C]">
                {settlementCsvText ? 'Ganti file CSV' : 'Pilih atau seret file CSV'}
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleFileInput(e, onSettlementCsvUpload)}
                className="hidden"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE5D8] pt-5">
            <button
              type="button"
              disabled={isLoading || !orderCsvText || !settlementCsvText}
              onClick={onRunCustom}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#C2410C] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#9A3412] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Periksa Selisih Dana</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {isLoading ? (
              <span className="text-xs font-medium text-[#C2410C]" role="status">
                {loadingLabel}
              </span>
            ) : (
              <span className="text-[11px] text-[#635B54]">
                Perhitungan Rupiah 100% deterministik &amp; aman.
              </span>
            )}
          </div>
        </div>

        {/* Right: Ready-to-Test Sample Scenarios */}
        <div className="rounded-2xl border border-[#DDD5C7] bg-[#FAF7F1] p-5 shadow-2xs sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1F1A17]">
              Uji Coba Instan (Data Contoh)
            </h2>
            <span className="rounded-full bg-[#EDE7DC] px-2.5 py-0.5 text-[10px] font-semibold text-[#635B54]">
              1 Klik
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#635B54]">
            Belum menyiapkan CSV sendiri? Jalankan salah satu skenario sintetis berikut untuk melihat alur verifikasi sampai terbit Surat Banding PDF.
          </p>

          <div className="mt-4 space-y-2.5">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2DACD] bg-white p-3.5 transition hover:border-[#C2410C]/45"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#1F1A17]">{preset.label}</div>
                  <div className="mt-0.5 text-xs leading-snug text-[#635B54]">
                    {preset.subtitle}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-md bg-[#F4F1EA] px-2 py-0.5 font-mono text-[10px] font-medium text-[#1F1A17]">
                      {preset.expectedOrders} resi
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        preset.expectedAnomalies > 0
                          ? 'bg-[#FCEEE9] text-[#A83609]'
                          : 'bg-[#E8F3ED] text-[#1A5B3B]'
                      }`}
                    >
                      {preset.expectedAnomalies} selisih
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onRunPreset(preset.id)}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD5C7] bg-[#FAF7F1] px-3 py-1.5 text-xs font-semibold text-[#1F1A17] transition hover:border-[#1F1A17] hover:bg-[#1F1A17] hover:text-white disabled:opacity-50"
                >
                  <Play className="h-3 w-3" strokeWidth={2} />
                  <span>Jalankan</span>
                </button>
              </div>
            ))}
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-[#635B54]">
            Setiap skenario memakai data uji sintetis dan tidak mengubah data toko Anda.
          </p>
        </div>
      </div>
    </div>
  );
}
