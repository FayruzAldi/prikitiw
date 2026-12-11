'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';

interface CategoryStat {
  type: string;
  count: number;
  amountRp: number;
}

interface CourierStat {
  courier: string;
  count: number;
  amountRp: number;
}

interface AnomalyBarChartProps {
  byCategory: CategoryStat[];
  byCourier: CourierStat[];
}

const SHORT_LABEL: Record<string, string> = {
  RETURN_PHYSICAL_CHECK: 'Retur',
  SHIPPING_OVERCHARGE: 'Ongkir',
  UNSETTLED_COMPLETED_ORDER: 'Tertahan',
  UNEXPECTED_FEE_DEDUCTION: 'Admin',
};

function formatCompactRp(amount: number) {
  if (amount >= 1_000_000) return `Rp${(amount / 1_000_000).toFixed(1)}jt`;
  if (amount >= 1_000) return `Rp${Math.round(amount / 1_000)}rb`;
  return `Rp${amount}`;
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function AnomalyBarChart({ byCategory, byCourier }: AnomalyBarChartProps) {
  const [mode, setMode] = useState<'category' | 'courier'>('category');
  const [showTable, setShowTable] = useState(false);

  const bars = useMemo(() => {
    if (mode === 'category') {
      return byCategory.map((item) => ({
        key: item.type,
        label: SHORT_LABEL[item.type] ?? item.type,
        amountRp: item.amountRp,
        count: item.count,
      }));
    }
    return byCourier.slice(0, 5).map((item) => ({
      key: item.courier,
      label: item.courier.replace(' Express', '').replace(' Reguler', ''),
      amountRp: item.amountRp,
      count: item.count,
    }));
  }, [mode, byCategory, byCourier]);

  const maxAmount = Math.max(1, ...bars.map((b) => b.amountRp));
  const peakKey = bars.reduce(
    (best, cur) => (cur.amountRp > best.amountRp ? cur : best),
    bars[0] ?? { key: '', amountRp: 0 }
  ).key;

  return (
    <div className="earth-card flex flex-col justify-between p-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#221A15]">Analitik Kebocoran Dana</h2>
          <button
            type="button"
            onClick={() => setShowTable((prev) => !prev)}
            aria-label={showTable ? 'Tampilkan grafik batang' : 'Tampilkan tabel angka'}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[#DDD6C9] bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#6B6056] transition hover:text-[#221A15]"
          >
            {showTable ? <BarChart3 className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
            {showTable ? 'Grafik' : 'Tabel'}
          </button>
        </div>

        {/* Segmented Pill Switcher (inspired by Income / Expense switcher in reference) */}
        <div className="mt-3 inline-flex rounded-full bg-[#E3DDD3] p-1">
          <button
            type="button"
            onClick={() => setMode('category')}
            className={`min-h-[38px] cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              mode === 'category'
                ? 'bg-[#C4421A] text-white shadow-sm'
                : 'text-[#6B6056] hover:text-[#221A15]'
            }`}
          >
            Per Kategori
          </button>
          <button
            type="button"
            onClick={() => setMode('courier')}
            className={`min-h-[38px] cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              mode === 'courier'
                ? 'bg-[#C4421A] text-white shadow-sm'
                : 'text-[#6B6056] hover:text-[#221A15]'
            }`}
          >
            Per Kurir
          </button>
        </div>
      </div>

      {bars.length === 0 || bars.every((b) => b.amountRp === 0) ? (
        <div className="mt-6 flex h-44 items-center justify-center rounded-2xl border border-dashed border-[#DDD6C9] bg-[#FAF8F4] p-4 text-center text-xs text-[#6B6056]">
          Jalankan audit CSV untuk melihat distribusi nilai kebocoran per kategori &amp; kurir.
        </div>
      ) : showTable ? (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#DDD6C9] text-[#6B6056]">
                <th className="py-2 pr-3">Segmen</th>
                <th className="py-2 pr-3">Kasus</th>
                <th className="py-2 text-right">Nilai Rupiah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD6C9]/60">
              {bars.map((b) => (
                <tr key={b.key}>
                  <td className="py-2 pr-3 font-medium text-[#221A15]">{b.label}</td>
                  <td className="py-2 pr-3 font-mono tabular-nums text-[#6B6056]">{b.count}×</td>
                  <td className="py-2 text-right font-mono font-semibold tabular-nums text-[#221A15]">
                    {formatRupiah(b.amountRp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className="mt-8 flex h-48 items-end justify-around gap-3 rounded-2xl bg-[#FAF8F4] px-4 pt-10 pb-4"
          role="img"
          aria-label="Grafik batang vertikal kebocoran dana"
        >
          {bars.map((bar) => {
            const heightPct = Math.max(12, Math.round((bar.amountRp / maxAmount) * 100));
            const isPeak = bar.key === peakKey && bar.amountRp > 0;
            return (
              <div key={bar.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="relative flex w-full max-w-[42px] flex-1 items-end justify-center">
                  {isPeak && (
                    <span className="absolute -top-7 whitespace-nowrap rounded-full bg-[#C4421A] px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm">
                      {formatCompactRp(bar.amountRp)}
                    </span>
                  )}
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`relative w-full rounded-t-xl transition-all duration-300 ${
                      isPeak ? 'bg-[#C4421A]' : 'bg-[#D4A548]'
                    }`}
                    title={`${bar.label}: ${formatRupiah(bar.amountRp)} (${bar.count} kasus)`}
                  >
                    <span className="absolute top-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#2A201A]" />
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-[11px] font-semibold text-[#221A15]">{bar.label}</div>
                  <div className="font-mono text-[10px] text-[#6B6056]">{bar.count}×</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
