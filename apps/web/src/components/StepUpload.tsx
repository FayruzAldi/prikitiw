'use client';

import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileSpreadsheet, Play, Upload } from 'lucide-react';
import {
  FeeCutIcon,
  PendingPayoutIcon,
  ReturnBoxCheckIcon,
  ShippingScaleIcon,
} from './icons/RekonIcons';
import Button from './ui/Button';
import CsvDropzone from './ui/Dropzone';
import TextField from './ui/TextField';
import Badge from './ui/Badge';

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
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="rk-card rounded-lg p-5 sm:p-6 lg:col-span-7">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
            Periksa Selisih Dana Toko Anda
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">
            Unggah 2 file CSV dari Seller Center Shopee atau TikTok Shop. Sistem mencocokkan ongkir, potongan biaya, pencairan tertahan, dan retur sebelum batas klaim 7–14 hari habis.
          </p>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
          <TextField
            id="store-name"
            label="Nama Toko"
            value={storeName}
            onChange={onChangeStoreName}
            placeholder="Langkah Lokal Bandung"
          />
          <TextField
            id="audit-period"
            label="Periode Laporan"
            value={auditPeriod}
            onChange={onChangeAuditPeriod}
            placeholder="1–7 Des 2026"
          />
          <TextField
            id="actor-name"
            label="Nama Pemeriksa"
            value={actorName}
            onChange={onChangeActorName}
            placeholder="Nama pemeriksa"
          />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <CsvDropzone
            label="1. Laporan Pesanan"
            description="Laporan Pesanan (.csv) — nomor pesanan, nomor resi, berat produk, dan status."
            dragTargetKey="order"
            activeDragTarget={dragTarget}
            setDragTarget={setDragTarget}
            csvText={orderCsvText}
            fileName={orderFileName}
            rowCount={orderRowCount}
            rowLabel="baris"
            onDrop={handleDrop}
            onFileInput={handleFileInput}
            onUpload={onOrderCsvUpload}
          />

          <CsvDropzone
            label="2. Laporan Penghasilan"
            description="Laporan Penghasilan (.csv) — potongan ongkir aktual, biaya admin, dan dana dilepas."
            dragTargetKey="settlement"
            activeDragTarget={dragTarget}
            setDragTarget={setDragTarget}
            csvText={settlementCsvText}
            fileName={settlementFileName}
            rowCount={settlementRowCount}
            rowLabel="baris"
            onDrop={handleDrop}
            onFileInput={handleFileInput}
            onUpload={onSettlementCsvUpload}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE5D8] pt-5">
          <Button
            type="button"
            disabled={isLoading || !orderCsvText || !settlementCsvText}
            onClick={onRunCustom}
          >
            <span>Periksa Selisih Dana</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Button>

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
      <div className="rounded-lg border border-neutral-300 bg-surface p-4 shadow-sm lg:col-span-5">
        <div>
          <h2 className="text-base font-semibold text-ink-primary">
            Uji Coba Instan
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-neutral-400">
            Belum menyiapkan CSV sendiri? Jalankan salah satu skenario sintetis berikut untuk melihat alur verifikasi sampai terbit Surat Banding PDF.
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-neutral-300 bg-surface p-3.5 shadow-xs transition-colors"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-ink-primary">
                  {preset.label}
                </div>
                <div className="mt-0.5 text-xs leading-snug text-neutral-400">
                  {preset.subtitle}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge variant="primary" className="font-mono text-[10px]">
                    {preset.expectedOrders} resi
                  </Badge>
                  <Badge
                    variant={preset.expectedAnomalies > 0 ? 'primary' : 'success'}
                    className="font-mono text-[10px] font-semibold"
                  >
                    {preset.expectedAnomalies} selisih
                  </Badge>
                </div>
              </div>

              <Button
                type="button"
                size="xs"
                disabled={isLoading}
                onClick={() => onRunPreset(preset.id)}
                className="shrink-0"
              >
                <span>Jalankan</span>
                <Play className="h-3 w-3" strokeWidth={2} />
              </Button>
            </div>
          ))}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-neutral-400">
          Setiap skenario memakai data uji sintetis dan tidak mengubah data toko Anda.
        </p>
      </div>
    </div>
  );
}
