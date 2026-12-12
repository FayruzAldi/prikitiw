/**
 * 100% Deterministic Financial Reconciliation Engine for RekonGuard.
 * Zero LLM arithmetic — all Rupiah discrepancies, SLA countdowns, and anomaly flags
 * are computed deterministically from canonical Order & Settlement records.
 */

export const AnomalyType = Object.freeze({
  SHIPPING_OVERCHARGE: 'SHIPPING_OVERCHARGE',
  UNEXPECTED_FEE_DEDUCTION: 'UNEXPECTED_FEE_DEDUCTION',
  UNSETTLED_COMPLETED_ORDER: 'UNSETTLED_COMPLETED_ORDER',
  RETURN_PHYSICAL_CHECK: 'RETURN_PHYSICAL_CHECK',
});

export const ANOMALY_TYPE_LABELS = Object.freeze({
  [AnomalyType.RETURN_PHYSICAL_CHECK]: 'Retur Hilang (Cek Fisik)',
  [AnomalyType.SHIPPING_OVERCHARGE]: 'Selisih Ongkir Kurir',
  [AnomalyType.UNSETTLED_COMPLETED_ORDER]: 'Dana Belum Cair',
  [AnomalyType.UNEXPECTED_FEE_DEDUCTION]: 'Potongan Biaya Berlebih',
});

/**
 * Convert internal anomaly enum code to a clear, human-friendly Indonesian business label.
 * @param {string} type
 * @returns {string}
 */
export function getAnomalyLabel(type) {
  if (!type) return 'Selisih Lainnya';
  if (ANOMALY_TYPE_LABELS[type]) return ANOMALY_TYPE_LABELS[type];
  return String(type)
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const DEFAULT_CONFIG = {
  auditReferenceDate: '2026-12-10',
  slaWindowDays: 14,
  shippingToleranceRp: 10000,
  maxExpectedFeeRate: 0.085,
  feeToleranceRp: 10000,
  settlementGraceDays: 3,
  minClaimAmount: 15000,
};

/**
 * Reconcile normalized orders against marketplace settlement records.
 * @param {object} params
 * @param {Array<object>} params.orders
 * @param {Array<object>} params.settlements
 * @param {object} [params.config]
 */
export function reconcileMarketplaceData({ orders = [], settlements = [], config = {} }) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const refDate = parseIsoDate(cfg.auditReferenceDate);

  const settlementByOrderId = new Map();
  for (const s of settlements) {
    if (s.orderId) {
      settlementByOrderId.set(s.orderId, s);
    }
  }

  const anomalies = [];
  const courierAnomalyCounts = new Map();
  const skuAnomalyCounts = new Map();

  for (const order of orders) {
    const settlement = settlementByOrderId.get(order.orderId) ?? null;

    // 1. RETURN_PHYSICAL_CHECK: Return marked delivered to seller, requires physical warehouse check in HITL
    if (order.orderStatus === 'RETURN_DELIVERED') {
      const eventDate = order.returnedAt || order.completedAt || cfg.auditReferenceDate;
      const sla = computeSla(eventDate, cfg.slaWindowDays, refDate);
      const claimAmount = order.productPrice;

      const anomaly = {
        orderId: order.orderId,
        trackingNumber: order.trackingNumber,
        sku: order.sku,
        productName: order.productName,
        courier: order.courier,
        type: AnomalyType.RETURN_PHYSICAL_CHECK,
        claimAmount,
        requiresPhysicalCheck: true,
        evidence: `Status retur tercatat "Terkirim ke Penjual" pada ${eventDate}, dana dipotong Rp${formatIdr(
          claimAmount
        )}. Wajib verifikasi fisik paket di rak gudang sebelum klaim.`,
        ...sla,
      };
      anomalies.push(anomaly);
      incrementCount(courierAnomalyCounts, order.courier);
      incrementCount(skuAnomalyCounts, order.sku);
      continue;
    }

    // 2. UNSETTLED_COMPLETED_ORDER: Completed past grace period but missing from settlement or zero net
    if (order.orderStatus === 'COMPLETED') {
      const completedDate = parseIsoDate(order.completedAt);
      const daysSinceCompletion = completedDate
        ? Math.floor((refDate.getTime() - completedDate.getTime()) / 86400000)
        : 0;

      if (daysSinceCompletion >= cfg.settlementGraceDays && (!settlement || settlement.netSettlement <= 0)) {
        const estimatedNet = Math.round(order.productPrice * (1 - cfg.maxExpectedFeeRate));
        const sla = computeSla(order.completedAt || cfg.auditReferenceDate, cfg.slaWindowDays, refDate);

        anomalies.push({
          orderId: order.orderId,
          trackingNumber: order.trackingNumber,
          sku: order.sku,
          productName: order.productName,
          courier: order.courier,
          type: AnomalyType.UNSETTLED_COMPLETED_ORDER,
          claimAmount: estimatedNet,
          requiresPhysicalCheck: false,
          evidence: `Pesanan selesai ${daysSinceCompletion} hari lalu (${order.completedAt}), tetapi belum ada pencairan dana di Settlement Report.`,
          ...sla,
        });
        incrementCount(skuAnomalyCounts, order.sku);
        continue;
      }
    }

    if (!settlement || order.orderStatus !== 'COMPLETED') {
      continue;
    }

    // 3. SHIPPING_OVERCHARGE: Actual shipping deducted exceeds expected shipping beyond tolerance
    const shippingDiff = settlement.actualShippingDeducted - order.expectedShipping;
    if (shippingDiff >= cfg.shippingToleranceRp) {
      const eventDate = settlement.settlementDate || order.completedAt || cfg.auditReferenceDate;
      const sla = computeSla(eventDate, cfg.slaWindowDays, refDate);
      const weightDiff =
        settlement.billedWeightGrams > 0 && order.masterWeightGrams > 0
          ? ` (berat master ${order.masterWeightGrams}g vs ditagih ${settlement.billedWeightGrams}g)`
          : '';

      anomalies.push({
        orderId: order.orderId,
        trackingNumber: order.trackingNumber,
        sku: order.sku,
        productName: order.productName,
        courier: order.courier,
        type: AnomalyType.SHIPPING_OVERCHARGE,
        claimAmount: shippingDiff,
        requiresPhysicalCheck: false,
        evidence: `Potongan ongkir aktual Rp${formatIdr(
          settlement.actualShippingDeducted
        )} melebihi estimasi Rp${formatIdr(order.expectedShipping)}${weightDiff}.`,
        ...sla,
      });
      incrementCount(courierAnomalyCounts, order.courier);
      incrementCount(skuAnomalyCounts, order.sku);
    }

    // 4. UNEXPECTED_FEE_DEDUCTION: Admin + service fee exceeds expected max fee rate + tolerance
    const totalFees = settlement.adminFee + settlement.serviceFee;
    const expectedMaxFee = Math.round(order.productPrice * cfg.maxExpectedFeeRate);
    const feeDiff = totalFees - expectedMaxFee;

    if (feeDiff >= cfg.feeToleranceRp) {
      const eventDate = settlement.settlementDate || order.completedAt || cfg.auditReferenceDate;
      const sla = computeSla(eventDate, cfg.slaWindowDays, refDate);

      anomalies.push({
        orderId: order.orderId,
        trackingNumber: order.trackingNumber,
        sku: order.sku,
        productName: order.productName,
        courier: order.courier,
        type: AnomalyType.UNEXPECTED_FEE_DEDUCTION,
        claimAmount: feeDiff,
        requiresPhysicalCheck: false,
        evidence: `Potongan biaya admin+layanan Rp${formatIdr(totalFees)} melebihi batas standar 8,5% (Rp${formatIdr(
          expectedMaxFee
        )}).`,
        ...sla,
      });
      incrementCount(skuAnomalyCounts, order.sku);
    }
  }

  const countsByType = {
    [AnomalyType.SHIPPING_OVERCHARGE]: 0,
    [AnomalyType.UNEXPECTED_FEE_DEDUCTION]: 0,
    [AnomalyType.UNSETTLED_COMPLETED_ORDER]: 0,
    [AnomalyType.RETURN_PHYSICAL_CHECK]: 0,
  };

  let totalPotentialLossRp = 0;
  let criticalSlaCount = 0;

  for (const item of anomalies) {
    countsByType[item.type] += 1;
    totalPotentialLossRp += item.claimAmount;
    if (item.urgency === 'CRITICAL') {
      criticalSlaCount += 1;
    }
  }

  const flaggedCouriers = Array.from(courierAnomalyCounts.entries())
    .filter(([, count]) => count >= 2)
    .map(([courier, anomalyCount]) => ({ courier, anomalyCount }))
    .sort((a, b) => b.anomalyCount - a.anomalyCount);

  const flaggedSkus = Array.from(skuAnomalyCounts.entries())
    .filter(([, count]) => count >= 2)
    .map(([sku, anomalyCount]) => ({ sku, anomalyCount }))
    .sort((a, b) => b.anomalyCount - a.anomalyCount);

  return {
    summary: {
      auditReferenceDate: cfg.auditReferenceDate,
      totalOrdersScanned: orders.length,
      totalSettlementsMatched: settlements.length,
      totalAnomalies: anomalies.length,
      totalPotentialLossRp,
      criticalSlaCount,
      countsByType,
    },
    anomalies,
    flaggedCouriers,
    flaggedSkus,
  };
}

function computeSla(eventDateStr, slaWindowDays, refDate) {
  const eventDate = parseIsoDate(eventDateStr) ?? refDate;
  const deadline = new Date(eventDate.getTime() + slaWindowDays * 86400000);
  const slaDaysRemaining = Math.floor((deadline.getTime() - refDate.getTime()) / 86400000);

  let urgency = 'MEDIUM';
  if (slaDaysRemaining < 0) urgency = 'EXPIRED';
  else if (slaDaysRemaining <= 3) urgency = 'CRITICAL';
  else if (slaDaysRemaining <= 7) urgency = 'HIGH';

  return {
    slaDeadline: deadline.toISOString().slice(0, 10),
    slaDaysRemaining,
    urgency,
  };
}

function parseIsoDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = dateStr.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) return null;
  const d = new Date(`${match[1]}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function incrementCount(map, key) {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + 1);
}

export function formatIdr(amount) {
  return Math.round(Number(amount) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
