import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '..', 'data', 'sample-week-w49');

// Deterministic PRNG (Mulberry32)
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20261210);

const SKUS = [
  { sku: 'SPT-LOKAL-40', name: 'Sepatu Kanvas Bandung Hitam 40', price: 280000, weight: 650 },
  { sku: 'SPT-LOKAL-42', name: 'Sepatu Kanvas Bandung Hitam 42', price: 280000, weight: 700 },
  { sku: 'SPT-RUN-41', name: 'Sepatu Lari Ringan Abu 41', price: 320000, weight: 600 },
  { sku: 'SND-KULIT-39', name: 'Sandal Kulit Kasual Coklat 39', price: 185000, weight: 450 },
  { sku: 'TAS-KANVAS-01', name: 'Tas Selempang Kanvas Olive', price: 145000, weight: 380 },
];

const COURIERS = ['J&T Express', 'JNE Reguler', 'SiCepat REG', 'SPX Standard'];

function formatDate(dayOffset) {
  // Base: 2026-12-01 + dayOffset
  const d = new Date(Date.UTC(2026, 11, 1 + dayOffset));
  return d.toISOString().slice(0, 10);
}

function toCsvLine(fields) {
  return fields
    .map((val) => {
      const s = String(val ?? '');
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    })
    .join(',');
}

const orderHeaders = [
  'No. Pesanan',
  'No. Resi',
  'Status Pesanan',
  'SKU Induk',
  'Nama Produk',
  'Total Harga Produk',
  'Ongkir Estimasi',
  'Berat Master (g)',
  'Opsi Pengiriman',
  'Waktu Pesanan Selesai',
  'Waktu Retur Diterima',
];

const settlementHeaders = [
  'No. Pesanan',
  'Potongan Ongkir',
  'Berat Ditagih Kurir (g)',
  'Biaya Administrasi',
  'Biaya Layanan',
  'Total Penghasilan',
  'Tanggal Dana Dilepas',
];

const orderRows = [toCsvLine(orderHeaders)];
const settlementRows = [toCsvLine(settlementHeaders)];

let seq = 1;

function nextIds(prefix = 'SHP') {
  const num = String(seq).padStart(4, '0');
  seq += 1;
  return {
    orderId: `2612W49-${prefix}-${num}`,
    trackingNumber: `${prefix === 'JT' ? 'JT' : 'SPX'}9900${num}`,
  };
}

// 1. 160 Normal Completed Orders (0 anomalies)
for (let i = 0; i < 160; i += 1) {
  const item = SKUS[Math.floor(rng() * SKUS.length)];
  const courier = COURIERS[Math.floor(rng() * COURIERS.length)];
  const { orderId, trackingNumber } = nextIds('ORD');
  const day = i % 7; // Dec 1..7
  const completedAt = formatDate(day);
  const settlementDate = formatDate(day + 1);
  const expectedShipping = 18000;
  const adminFee = Math.round(item.price * 0.045);
  const serviceFee = Math.round(item.price * 0.03); // Total 7.5% <= 8.5%
  const netSettlement = item.price - adminFee - serviceFee;

  orderRows.push(
    toCsvLine([
      orderId,
      trackingNumber,
      'Selesai',
      item.sku,
      item.name,
      item.price,
      expectedShipping,
      item.weight,
      courier,
      completedAt,
      '',
    ])
  );

  settlementRows.push(
    toCsvLine([
      orderId,
      expectedShipping,
      item.weight,
      adminFee,
      serviceFee,
      netSettlement,
      settlementDate,
    ])
  );
}

// 2. 4 RETURN_DELIVERED Orders (Total Rp1.120.000, SLA 2-5 days remaining on 2026-12-10)
const returnDays = [-3, -2, -1, 0]; // Nov 28, Nov 29, Nov 30, Dec 1 -> +14d = Dec 12..15 (2-5 days left)
for (let i = 0; i < 4; i += 1) {
  const item = SKUS[1]; // Rp280.000 x 4 = Rp1.120.000
  const { orderId, trackingNumber } = nextIds('RET');
  const returnedAt = formatDate(returnDays[i]);

  orderRows.push(
    toCsvLine([
      orderId,
      trackingNumber,
      'Retur Terkirim ke Penjual',
      item.sku,
      item.name,
      item.price,
      18000,
      item.weight,
      'J&T Express',
      '',
      returnedAt,
    ])
  );

  settlementRows.push(
    toCsvLine([orderId, 18000, item.weight, 0, 0, 0, returnedAt])
  );
}

// 3. 11 SHIPPING_OVERCHARGE Orders on J&T Express (Total Rp224.000)
const overcharges = [16000, 18000, 20000, 22000, 24000, 20000, 18000, 22000, 24000, 20000, 20000]; // sum = 224.000
for (let i = 0; i < 11; i += 1) {
  const item = SKUS[i % 3];
  const { orderId, trackingNumber } = nextIds('OVC');
  const completedAt = formatDate(i % 5);
  const settlementDate = formatDate((i % 5) + 1);
  const expectedShipping = 18000;
  const actualShipping = expectedShipping + overcharges[i];
  const billedWeight = item.weight + 900 + i * 50;
  const adminFee = Math.round(item.price * 0.045);
  const serviceFee = Math.round(item.price * 0.03);
  const netSettlement = item.price - adminFee - serviceFee - overcharges[i];

  orderRows.push(
    toCsvLine([
      orderId,
      trackingNumber,
      'Selesai',
      item.sku,
      item.name,
      item.price,
      expectedShipping,
      item.weight,
      'J&T Express',
      completedAt,
      '',
    ])
  );

  settlementRows.push(
    toCsvLine([
      orderId,
      actualShipping,
      billedWeight,
      adminFee,
      serviceFee,
      netSettlement,
      settlementDate,
    ])
  );
}

// 4. 2 UNSETTLED_COMPLETED_ORDER (Completed Dec 2 & Dec 3 -> missing from settlement)
const unsettledItems = [
  { sku: 'SPT-RUN-41', name: 'Sepatu Lari Ringan Abu 41', price: 320000, weight: 600, day: 1 },
  { sku: 'SPT-LOKAL-40', name: 'Sepatu Kanvas Bandung Hitam 40', price: 280000, weight: 650, day: 2 },
];
for (const u of unsettledItems) {
  const { orderId, trackingNumber } = nextIds('UNS');
  orderRows.push(
    toCsvLine([
      orderId,
      trackingNumber,
      'Selesai',
      u.sku,
      u.name,
      u.price,
      18000,
      u.weight,
      'SiCepat REG',
      formatDate(u.day),
      '',
    ])
  );
  // Intentionally NOT added to settlementRows
}

// 5. 3 UNEXPECTED_FEE_DEDUCTION Orders (+Rp35.000, +Rp42.000, +Rp38.000 above 8.5%)
const extraFees = [35000, 42000, 38000];
for (let i = 0; i < 3; i += 1) {
  const item = SKUS[i];
  const { orderId, trackingNumber } = nextIds('FEE');
  const completedAt = formatDate(i + 1);
  const settlementDate = formatDate(i + 2);
  const baseMaxFee = Math.round(item.price * 0.085);
  const adminFee = Math.round(baseMaxFee * 0.6);
  const serviceFee = baseMaxFee - adminFee + extraFees[i];
  const netSettlement = item.price - adminFee - serviceFee;

  orderRows.push(
    toCsvLine([
      orderId,
      trackingNumber,
      'Selesai',
      item.sku,
      item.name,
      item.price,
      18000,
      item.weight,
      'JNE Reguler',
      completedAt,
      '',
    ])
  );

  settlementRows.push(
    toCsvLine([
      orderId,
      18000,
      item.weight,
      adminFee,
      serviceFee,
      netSettlement,
      settlementDate,
    ])
  );
}

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'order_report_shopee_w49.csv'), orderRows.join('\n') + '\n', 'utf8');
writeFileSync(join(OUT_DIR, 'settlement_report_shopee_w49.csv'), settlementRows.join('\n') + '\n', 'utf8');

console.log(`Generated ${orderRows.length - 1} order rows and ${settlementRows.length - 1} settlement rows in ${OUT_DIR}`);
