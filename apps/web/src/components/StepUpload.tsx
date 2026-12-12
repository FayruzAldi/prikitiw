'use client';

import React from 'react';
import { ArrowRight, FileSpreadsheet, Play, Upload } from 'lucide-react';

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
  function readFile(
    e: React.ChangeEvent<HTMLInputElement>,
    cb: (content: string, name: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      cb(typeof reader.result === 'string' ? reader.result : '', file.name);
    };
    reader.readAsText(file);
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Left: Main 2-CSV Upload Form */}
      <div className="lg:col-span-7">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1F1A17]">
          Periksa Selisih Dana Toko Anda
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#635B54]">
          Unggah 2 file CSV standar dari Seller Center Shopee atau TikTok Shop. Sistem akan mencocokkan ongkir, biaya admin, pencairan tertahan, dan retur sebelum batas klaim 7–14 hari habis.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="store-name" className="block text-xs font-medium text-[#1F1A17]">
              Nama Toko
            </label>
            <input
              id="store-name"
              value={storeName}
              onChange={(e) => onChangeStoreName(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-white px-3 py-2 text-sm text-[#1F1A17]"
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
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-white px-3 py-2 text-sm text-[#1F1A17]"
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
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-white px-3 py-2 text-sm text-[#1F1A17]"
            />
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="flex min-h-[132px] cursor-pointer flex-col justify-between rounded-xl border border-dashed border-[#CFC8BA] bg-[#F4F1EA]/60 p-4 transition hover:border-[#C2410C] hover:bg-[#F4F1EA]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#1F1A17]">1. Laporan Pesanan</span>
              <Upload className="h-4 w-4 text-[#635B54]" strokeWidth={1.5} />
            </div>
            <div className="my-2 text-xs text-[#635B54]">
              {orderFileName ? (
                <span className="font-mono font-medium text-[#1E6B45]">{orderFileName}</span>
              ) : (
                'Order Report (.csv) — berisi nomor pesanan, resi, berat master, dan status.'
              )}
            </div>
            <span className="text-xs font-medium text-[#C2410C]">
              {orderCsvText ? 'Ganti file' : 'Pilih file CSV'}
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => readFile(e, onOrderCsvUpload)}
              className="hidden"
            />
          </label>

          <label className="flex min-h-[132px] cursor-pointer flex-col justify-between rounded-xl border border-dashed border-[#CFC8BA] bg-[#F4F1EA]/60 p-4 transition hover:border-[#C2410C] hover:bg-[#F4F1EA]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#1F1A17]">2. Laporan Penghasilan</span>
              <FileSpreadsheet className="h-4 w-4 text-[#635B54]" strokeWidth={1.5} />
            </div>
            <div className="my-2 text-xs text-[#635B54]">
              {settlementFileName ? (
                <span className="font-mono font-medium text-[#1E6B45]">{settlementFileName}</span>
              ) : (
                'Income / Settlement (.csv) — berisi potongan ongkir aktual, admin, dan dana dilepas.'
              )}
            </div>
            <span className="text-xs font-medium text-[#C2410C]">
              {settlementCsvText ? 'Ganti file' : 'Pilih file CSV'}
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => readFile(e, onSettlementCsvUpload)}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={isLoading || !orderCsvText || !settlementCsvText}
            onClick={onRunCustom}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#C2410C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#9A3412] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Periksa Selisih Dana</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </button>

          {isLoading && (
            <span className="text-xs font-medium text-[#635B54]" role="status">
              {loadingLabel}
            </span>
          )}
        </div>
      </div>

      {/* Right: Ready-to-Test Sample Scenarios (Clean flat list, no nested cards) */}
      <div className="border-t border-[#E4DFD5] pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
        <h2 className="text-base font-semibold text-[#1F1A17]">
          Atau Coba Langsung Data Contoh
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#635B54]">
          Pilih salah satu skenario sintetis berikut untuk menguji alur lengkap dalam 1 klik tanpa menyiapkan file sendiri.
        </p>

        <div className="mt-4 divide-y divide-[#E4DFD5] border-y border-[#E4DFD5]">
          {presets.map((preset) => (
            <div key={preset.id} className="flex items-center justify-between gap-3 py-3.5">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#1F1A17]">{preset.label}</div>
                <div className="mt-0.5 text-xs text-[#635B54]">{preset.subtitle}</div>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => onRunPreset(preset.id)}
                className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-[#F4F1EA] px-3 py-1.5 text-xs font-semibold text-[#1F1A17] transition hover:border-[#1F1A17] hover:bg-[#ECE7DD] disabled:opacity-50"
              >
                <Play className="h-3 w-3" strokeWidth={1.5} />
                <span>Jalankan</span>
              </button>
            </div>
          ))}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-[#635B54]">
          Seluruh perhitungan selisih Rupiah dan hitung mundur batas klaim 14 hari dijalankan secara deterministik tanpa mengubah data asli Anda.
        </p>
      </div>
    </div>
  );
}
