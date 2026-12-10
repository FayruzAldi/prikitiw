/**
 * Deterministic RFC-4180 CSV parser & Two-Stage Adaptive Schema Mapper
 * for Indonesian marketplace Seller Center exports (Shopee / TikTok Shop).
 */

const ORDER_SYNONYMS = {
  orderId: ['no. pesanan', 'no pesanan', 'order id', 'order_id', 'id pesanan'],
  trackingNumber: ['no. resi', 'no resi', 'tracking number', 'tracking_number', 'resi'],
  orderStatus: ['status pesanan', 'order status', 'status_pesanan', 'status'],
  sku: ['sku induk', 'nomor referensi sku', 'sku', 'seller sku'],
  productName: ['nama produk', 'product name', 'nama barang'],
  productPrice: ['total harga produk', 'harga produk', 'product price', 'harga jual'],
  expectedShipping: ['ongkir estimasi', 'perkiraan ongkir', 'ongkos kirim dibayar pembeli', 'expected shipping'],
  masterWeightGrams: ['berat master (g)', 'berat produk (g)', 'master weight (g)', 'berat (g)'],
  courier: ['opsi pengiriman', 'ekspedisi', 'courier', 'kurir'],
  completedAt: ['waktu pesanan selesai', 'tanggal selesai', 'completed at', 'waktu selesai'],
  returnedAt: ['waktu retur diterima', 'tanggal retur', 'returned at', 'waktu retur'],
};

const SETTLEMENT_SYNONYMS = {
  orderId: ['no. pesanan', 'no pesanan', 'order id', 'order_id', 'id pesanan'],
  actualShippingDeducted: ['potongan ongkir', 'ongkir aktual', 'actual shipping', 'biaya pengiriman aktual'],
  billedWeightGrams: ['berat ditagih kurir (g)', 'berat aktual (g)', 'billed weight (g)', 'berat kurir (g)'],
  adminFee: ['biaya administrasi', 'biaya admin', 'admin fee'],
  serviceFee: ['biaya layanan', 'biaya program', 'service fee', 'biaya layanan xtra'],
  netSettlement: ['total penghasilan', 'dana dilepas', 'net settlement', 'penghasilan bersih'],
  settlementDate: ['tanggal dana dilepas', 'tanggal pencairan', 'settlement date'],
};

const REQUIRED_FIELDS = {
  order: ['orderId', 'orderStatus', 'productPrice', 'expectedShipping'],
  settlement: ['orderId', 'actualShippingDeducted', 'adminFee', 'serviceFee', 'netSettlement'],
};

const NUMERIC_FIELDS = new Set([
  'productPrice',
  'expectedShipping',
  'masterWeightGrams',
  'actualShippingDeducted',
  'billedWeightGrams',
  'adminFee',
  'serviceFee',
  'netSettlement',
]);

/**
 * Parse RFC-4180 CSV text into headers and row objects.
 * Supports quoted fields, commas inside quotes, and CRLF/LF newlines.
 * @param {string} csvText
 */
export function parseCsv(csvText) {
  if (typeof csvText !== 'string' || !csvText.trim()) {
    throw new Error('CSV input must be a non-empty string.');
  }

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, ''); // Strip UTF-8 BOM if present

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') {
        i += 1;
      }
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) {
    throw new Error('CSV must contain a header row and at least one data row.');
  }

  const headers = rows[0];
  const records = rows.slice(1).map((cells) => {
    const record = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? '';
    });
    return record;
  });

  return { headers, records };
}

/**
 * Parse Indonesian Rupiah or plain numeric strings into clean JS numbers.
 * Examples: "Rp 285.000" -> 285000, "-28.000" -> -28000, "" -> 0.
 * @param {string|number} value
 */
export function parseIdrNumber(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') return 0;

  const trimmed = value.trim();
  if (!trimmed) return 0;

  const isNegative = trimmed.startsWith('-') || trimmed.includes('(-');
  const cleaned = trimmed
    .replace(/rp/gi, '')
    .replace(/[^0-9.,-]/g, '');

  if (!cleaned) return 0;

  // Indonesian thousands separator uses dots (e.g. 285.000)
  let normalized = cleaned;
  if (/^\-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\-?\d+(,\d{1,2})$/.test(cleaned)) {
    normalized = cleaned.replace(',', '.');
  } else {
    normalized = cleaned.replace(/[.,]/g, (m, offset, str) => {
      // If dot/comma is followed by exactly 3 digits at end, treat as thousand separator
      return str.length - offset - 1 === 3 ? '' : m;
    });
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return 0;
  return isNegative && parsed > 0 ? -parsed : parsed;
}

/**
 * Two-Stage Adaptive Schema Mapping:
 * Stage 1: Deterministic synonym dictionary lookup.
 * Stage 2: Optional LLM column mapper if required fields are missing.
 *
 * @param {string[]} headers
 * @param {'order'|'settlement'} schemaType
 * @param {Function} [optionalLlmMapper]
 */
export async function mapColumns(headers, schemaType, optionalLlmMapper = null) {
  const dictionary = schemaType === 'order' ? ORDER_SYNONYMS : SETTLEMENT_SYNONYMS;
  if (!dictionary) {
    throw new Error(`Unknown schemaType "${schemaType}". Expected "order" or "settlement".`);
  }

  const columnMap = {};
  const unmappedHeaders = [];

  for (const rawHeader of headers) {
    const normalized = rawHeader.trim().toLowerCase();
    let matchedField = null;

    for (const [canonicalField, synonyms] of Object.entries(dictionary)) {
      if (synonyms.includes(normalized) || canonicalField.toLowerCase() === normalized) {
        matchedField = canonicalField;
        break;
      }
    }

    if (matchedField && !columnMap[matchedField]) {
      columnMap[matchedField] = rawHeader;
    } else {
      unmappedHeaders.push(rawHeader);
    }
  }

  let mappingMode = 'deterministic';
  let missingRequired = REQUIRED_FIELDS[schemaType].filter((f) => !columnMap[f]);

  if (missingRequired.length > 0 && typeof optionalLlmMapper === 'function') {
    const llmSuggestions = await optionalLlmMapper({
      headers,
      unmappedHeaders,
      missingRequired,
      schemaType,
    });
    if (llmSuggestions && typeof llmSuggestions === 'object') {
      for (const [canonicalField, headerName] of Object.entries(llmSuggestions)) {
        if (headers.includes(headerName) && !columnMap[canonicalField]) {
          columnMap[canonicalField] = headerName;
        }
      }
      mappingMode = 'hybrid-llm-assisted';
      missingRequired = REQUIRED_FIELDS[schemaType].filter((f) => !columnMap[f]);
    }
  }

  const mappedRatio =
    headers.length > 0 ? (headers.length - unmappedHeaders.length) / headers.length : 0;
  const requiredPenalty = missingRequired.length * 0.25;
  const confidence = Math.max(0, Math.min(1, Number((mappedRatio - requiredPenalty).toFixed(2))));

  return {
    schemaType,
    columnMap,
    confidence,
    missingRequired,
    unmappedHeaders,
    mappingMode,
  };
}

/**
 * Normalize parsed CSV rows into canonical RekonGuard records.
 * @param {Array<Record<string, string>>} rows
 * @param {Record<string, string>} columnMap
 * @param {'order'|'settlement'} schemaType
 */
export function normalizeRecords(rows, columnMap, schemaType) {
  const dictionary = schemaType === 'order' ? ORDER_SYNONYMS : SETTLEMENT_SYNONYMS;
  const canonicalKeys = Object.keys(dictionary);

  return rows.map((row) => {
    const normalized = {};
    for (const key of canonicalKeys) {
      const sourceHeader = columnMap[key];
      const rawValue = sourceHeader ? row[sourceHeader] ?? '' : '';
      if (NUMERIC_FIELDS.has(key)) {
        normalized[key] = parseIdrNumber(rawValue);
      } else {
        normalized[key] = String(rawValue).trim();
      }
    }
    if (schemaType === 'order') {
      normalized.orderStatus = normalizeOrderStatus(normalized.orderStatus);
    }
    return normalized;
  });
}

function normalizeOrderStatus(rawStatus) {
  const s = String(rawStatus || '').trim().toUpperCase();
  if (s === 'COMPLETED' || s === 'SELESAI' || s === 'PESANAN SELESAI') return 'COMPLETED';
  if (
    s === 'RETURN_DELIVERED' ||
    s === 'RETUR TERKIRIM' ||
    s === 'RETUR TERKIRIM KE PENJUAL' ||
    s === 'RETUR SELESAI'
  ) {
    return 'RETURN_DELIVERED';
  }
  if (s === 'CANCELLED' || s === 'DIBATALKAN') return 'CANCELLED';
  return s || 'UNKNOWN';
}

/**
 * Stage 2 LLM-assisted column mapper (1 call per CSV file when headers change).
 * Safely returns {} if apiKey is missing or the request fails.
 * @param {object} [options]
 */
export function createGeminiColumnMapper(options = {}) {
  const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY ?? '';
  const model = options.model ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  return async function geminiColumnMapper({ headers, unmappedHeaders, missingRequired, schemaType }) {
    if (!apiKey || typeof fetchImpl !== 'function') {
      return {};
    }

    const prompt = JSON.stringify({
      instruction:
        'Map each missing canonical field to the best matching header from unmappedHeaders/headers. Return JSON object { canonicalField: exactHeaderName } only.',
      schemaType,
      missingRequired,
      unmappedHeaders,
      headers,
    });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0 },
        }),
      });
      if (!response.ok) return {};
      const payload = await response.json();
      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return {};
      const parsed = JSON.parse(rawText);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  };
}
