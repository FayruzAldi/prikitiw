import React from 'react';
import {
  FeeCutIcon,
  LedgerAuditIcon,
  PendingPayoutIcon,
  ReturnBoxCheckIcon,
  ShippingScaleIcon,
} from '@/components/icons/RekonIcons';

export interface AnomalyMeta {
  type: string;
  label: string;
  shortLabel: string;
  pillClass: string;
  barColor: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const ANOMALY_META_MAP: Record<string, AnomalyMeta> = {
  RETURN_PHYSICAL_CHECK: {
    type: 'RETURN_PHYSICAL_CHECK',
    label: 'Retur Hilang (Cek Fisik)',
    shortLabel: 'Cek Fisik Retur',
    pillClass: 'border border-[#E7C98F] bg-[#FAF0DC] text-[#855209]',
    barColor: '#9A6310',
    Icon: ReturnBoxCheckIcon,
  },
  SHIPPING_OVERCHARGE: {
    type: 'SHIPPING_OVERCHARGE',
    label: 'Selisih Ongkir Kurir',
    shortLabel: 'Selisih Ongkir',
    pillClass: 'border border-[#F1C4B4] bg-[#FCEEE9] text-[#A83609]',
    barColor: '#C2410C',
    Icon: ShippingScaleIcon,
  },
  UNSETTLED_COMPLETED_ORDER: {
    type: 'UNSETTLED_COMPLETED_ORDER',
    label: 'Dana Belum Cair',
    shortLabel: 'Belum Cair',
    pillClass: 'border border-[#D5CEC2] bg-[#ECE7DD] text-[#1F1A17]',
    barColor: '#1F1A17',
    Icon: PendingPayoutIcon,
  },
  UNEXPECTED_FEE_DEDUCTION: {
    type: 'UNEXPECTED_FEE_DEDUCTION',
    label: 'Potongan Biaya Berlebih',
    shortLabel: 'Potongan Biaya',
    pillClass: 'border border-[#BBDAC9] bg-[#E8F3ED] text-[#1A5B3B]',
    barColor: '#1E6B45',
    Icon: FeeCutIcon,
  },
};

export function getAnomalyMeta(type: string): AnomalyMeta {
  if (ANOMALY_META_MAP[type]) {
    return ANOMALY_META_MAP[type];
  }
  const readable = String(type || 'Selisih Lainnya')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return {
    type,
    label: readable,
    shortLabel: readable,
    pillClass: 'border border-[#DDD5C7] bg-[#F4F1EA] text-[#1F1A17]',
    barColor: '#635B54',
    Icon: LedgerAuditIcon,
  };
}
