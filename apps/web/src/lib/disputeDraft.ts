export interface DraftCaseItem {
  orderId: string;
  type: string;
  claimAmount: number;
  physicalVerificationNote?: string;
}

const ANOMALY_LABELS: Record<string, string> = {
  RETURN_PHYSICAL_CHECK: 'Retur Hilang (Cek Fisik)',
  SHIPPING_OVERCHARGE: 'Selisih Ongkir Kurir',
  UNSETTLED_COMPLETED_ORDER: 'Dana Belum Cair',
  UNEXPECTED_FEE_DEDUCTION: 'Potongan Biaya Berlebih',
};

function getHumanAnomalyLabel(type: string): string {
  if (!type) return 'Selisih Lainnya';
  if (ANOMALY_LABELS[type]) return ANOMALY_LABELS[type];
  return String(type)
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function formatRupiah(amount: number) {
  return `Rp${Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/**
 * Pure TypeScript helper (safe for both server and client) that builds a polite,
 * ready-to-paste Indonesian chat message for Shopee / TikTok Shop Seller Center CS.
 */
export function buildMarketplaceChatDraft({
  ticketId,
  storeName,
  auditPeriod,
  totalClaimAmount,
  cases = [],
}: {
  ticketId: string;
  storeName?: string;
  auditPeriod?: string;
  totalClaimAmount?: number;
  cases?: DraftCaseItem[];
}): string {
  const safeStore = storeName?.trim() || 'Toko Kami';
  const safePeriod = auditPeriod?.trim() || 'periode berjalan';
  const safeTicket = ticketId?.trim() || 'RG-DSP';
  const totalAmount =
    typeof totalClaimAmount === 'number' && totalClaimAmount > 0
      ? totalClaimAmount
      : cases.reduce((sum, item) => sum + (Number(item.claimAmount) || 0), 0);

  const counts = new Map<string, number>();
  for (const item of cases) {
    const label = getHumanAnomalyLabel(item.type);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  const categoryLines = Array.from(counts.entries()).map(
    ([label, count]) => `- ${label}: ${count} pesanan`
  );

  const maxOrders = 8;
  const listedOrderIds = cases.slice(0, maxOrders).map((c) => c.orderId);
  const remaining = cases.length - listedOrderIds.length;
  const orderSummaryLine =
    listedOrderIds.length > 0
      ? listedOrderIds.join(', ') +
        (remaining > 0 ? `, dan ${remaining} pesanan lainnya terlampir pada PDF.` : '.')
      : 'Terlampir pada berkas PDF.';

  return [
    `Halo Tim Seller Center, saya dari toko *${safeStore}* ingin mengajukan banding & peninjauan selisih dana untuk periode *${safePeriod}* (Ref Tiket: ${safeTicket}).`,
    '',
    `Total klaim yang kami ajukan sebesar *${formatRupiah(totalAmount)}* atas *${cases.length} pesanan* dengan rincian kategori:`,
    ...(categoryLines.length > 0 ? categoryLines : ['- Selisih dana transaksi sesuai lampiran PDF']),
    '',
    `Nomor Pesanan terkait: ${orderSummaryLine}`,
    '',
    'Bersama chat ini kami lampirkan berkas PDF *Paket Bukti Banding* sebagai rincian resmi. Mohon bantuannya untuk proses verifikasi dan pengembalian dana ke saldo toko kami. Terima kasih.',
  ].join('\n');
}
