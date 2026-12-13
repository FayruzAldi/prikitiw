import { formatIdr, getAnomalyLabel } from './reconciliationEngine.js';

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 523
const MIN_CONTENT_Y = 64;

const COLORS = {
  espresso: '#1F1A17',
  cream: '#F4F1EA',
  tinted: '#FAF7F1',
  oat: '#EDE7DC',
  border: '#E2DACD',
  muted: '#635B54',
  terracotta: '#C2410C',
  terracottaDark: '#A83609',
  terracottaBg: '#FCEEE9',
  terracottaBorder: '#F1C4B4',
  sandText: '#E6B89C',
  mutedLight: '#D5CCC0',
  mutedLabel: '#C8BEB0',
  success: '#1E6B45',
  warning: '#855209',
  white: '#FFFFFF',
};

const TYPE_DOT_COLOR = {
  RETURN_PHYSICAL_CHECK: '#9A6310',
  SHIPPING_OVERCHARGE: '#C2410C',
  UNSETTLED_COMPLETED_ORDER: '#1F1A17',
  UNEXPECTED_FEE_DEDUCTION: '#1E6B45',
};

function rgb(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

function sanitizeAscii(text) {
  return String(text ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfText(text) {
  return sanitizeAscii(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Deterministic Helvetica width estimator (in points) for right-alignment & clean line wrapping.
 */
function estimateTextWidth(text, size, bold = false) {
  const s = sanitizeAscii(text);
  let units = 0;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === 'i' || ch === 'l' || ch === 'I' || ch === '.' || ch === ',' || ch === ':' || ch === ' ' || ch === '|') {
      units += 0.28;
    } else if (ch === 'f' || ch === 'j' || ch === 'r' || ch === 't' || ch === '-' || ch === '(' || ch === ')') {
      units += 0.35;
    } else if (ch === 'm' || ch === 'w' || ch === 'M' || ch === 'W') {
      units += 0.82;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.67;
    } else if (ch >= '0' && ch <= '9') {
      units += 0.56;
    } else {
      units += 0.52;
    }
  }
  const boldFactor = bold ? 1.05 : 1.0;
  return units * size * boldFactor;
}

function wrapText(text, maxWidthPt, size, bold = false) {
  const clean = sanitizeAscii(text);
  if (!clean) return ['-'];
  const words = clean.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, size, bold) <= maxWidthPt) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (estimateTextWidth(word, size, bold) <= maxWidthPt) {
        current = word;
      } else {
        // Hard-break very long tokens (e.g. long tracking codes)
        let chunk = '';
        for (const ch of word) {
          if (estimateTextWidth(chunk + ch, size, bold) > maxWidthPt && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fillRect(ops, x, y, w, h, hex) {
  ops.push(`${rgb(hex)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
}

function strokeRect(ops, x, y, w, h, hex, lineWidth = 0.75) {
  ops.push(
    `${lineWidth.toFixed(2)} w ${rgb(hex)} RG ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(
      2
    )} re S`
  );
}

function roundedRectPath(x, y, w, h, r) {
  const k = 0.55228475 * r;
  return [
    `${(x + r).toFixed(2)} ${y.toFixed(2)} m`,
    `${(x + w - r).toFixed(2)} ${y.toFixed(2)} l`,
    `${(x + w - r + k).toFixed(2)} ${y.toFixed(2)} ${(x + w).toFixed(2)} ${(y + r - k).toFixed(2)} ${(
      x + w
    ).toFixed(2)} ${(y + r).toFixed(2)} c`,
    `${(x + w).toFixed(2)} ${(y + h - r).toFixed(2)} l`,
    `${(x + w).toFixed(2)} ${(y + h - r + k).toFixed(2)} ${(x + w - r + k).toFixed(2)} ${(y + h).toFixed(
      2
    )} ${(x + w - r).toFixed(2)} ${(y + h).toFixed(2)} c`,
    `${(x + r).toFixed(2)} ${(y + h).toFixed(2)} l`,
    `${(x + r - k).toFixed(2)} ${(y + h).toFixed(2)} ${x.toFixed(2)} ${(y + h - r + k).toFixed(
      2
    )} ${x.toFixed(2)} ${(y + h - r).toFixed(2)} c`,
    `${x.toFixed(2)} ${(y + r).toFixed(2)} l`,
    `${x.toFixed(2)} ${(y + r - k).toFixed(2)} ${(x + r - k).toFixed(2)} ${y.toFixed(2)} ${(
      x + r
    ).toFixed(2)} ${y.toFixed(2)} c h`,
  ].join(' ');
}

function fillRoundedRect(ops, x, y, w, h, r, fillHex, strokeHex = null, lineWidth = 0.75) {
  const path = roundedRectPath(x, y, w, h, r);
  if (strokeHex) {
    ops.push(`${lineWidth.toFixed(2)} w ${rgb(fillHex)} rg ${rgb(strokeHex)} RG ${path} B`);
  } else {
    ops.push(`${rgb(fillHex)} rg ${path} f`);
  }
}

function drawLine(ops, x1, y1, x2, y2, hex, lineWidth = 0.75) {
  ops.push(
    `${lineWidth.toFixed(2)} w ${rgb(hex)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(
      2
    )} ${y2.toFixed(2)} l S`
  );
}

function drawCircle(ops, cx, cy, r, hex) {
  const k = 0.55228475 * r;
  ops.push(
    `${rgb(hex)} rg ` +
      `${(cx + r).toFixed(2)} ${cy.toFixed(2)} m ` +
      `${(cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + r).toFixed(
        2
      )} ${cx.toFixed(2)} ${(cy + r).toFixed(2)} c ` +
      `${(cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(cx - r).toFixed(2)} ${(cy + k).toFixed(
        2
      )} ${(cx - r).toFixed(2)} ${cy.toFixed(2)} c ` +
      `${(cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - r).toFixed(
        2
      )} ${cx.toFixed(2)} ${(cy - r).toFixed(2)} c ` +
      `${(cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy - k).toFixed(
        2
      )} ${(cx + r).toFixed(2)} ${cy.toFixed(2)} c f`
  );
}

function drawText(ops, { text, x, y, size = 9, bold = false, color = COLORS.espresso }) {
  const font = bold ? '/F2' : '/F1';
  ops.push(
    `BT ${rgb(color)} rg ${font} ${size.toFixed(2)} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(
      2
    )} Tm (${escapePdfText(text)}) Tj ET`
  );
}

function drawRightText(ops, { text, rightX, y, size = 9, bold = false, color = COLORS.espresso }) {
  const w = estimateTextWidth(text, size, bold);
  drawText(ops, { text, x: rightX - w, y, size, bold, color });
}

/**
 * Native Vector RekonGuard Logo (exact 256x256 geometric R + 45-deg Terracotta reconciliation leg).
 */
function drawRekonLogo(ops, x, topY, sizePt) {
  const s = sizePt / 256;
  ops.push('q');
  ops.push(`${s.toFixed(6)} 0 0 ${(-s).toFixed(6)} ${x.toFixed(2)} ${topY.toFixed(2)} cm`);

  // Warm Cream rounded-square badge (contrasts crisply on Espresso header)
  ops.push(
    `${rgb(COLORS.cream)} rg ` +
      '56 0 m 200 0 l 230.93 0 256 25.07 256 56 c ' +
      '256 200 l 256 230.93 230.93 256 200 256 c ' +
      '56 256 l 25.07 256 0 230.93 0 200 c ' +
      '0 56 l 0 25.07 25.07 0 56 0 c h f'
  );

  // Geometric "R" body in Espresso (even-odd cutout)
  ops.push(
    `${rgb(COLORS.espresso)} rg ` +
      '65 56 m 137 56 l 161.85 56 182 76.15 182 101 c ' +
      '182 125.85 161.85 146 137 146 c 95 146 l 95 200 l 65 200 l h ' +
      '95 86 m 137 86 l 145.28 86 152 92.72 152 101 c ' +
      '152 109.28 145.28 116 137 116 c 95 116 l h f*'
  );

  // 45-degree interlocking Terracotta reconciliation leg
  ops.push(`${rgb(COLORS.terracotta)} rg 113 152 m 143 152 l 191 200 l 161 200 l h f`);

  ops.push('Q');
}

function drawTableHeader(ops, topY) {
  const h = 22;
  const bottomY = topY - h;
  fillRect(ops, MARGIN_X, bottomY, CONTENT_W, h, COLORS.espresso);
  const textY = bottomY + 7.5;
  drawText(ops, { text: 'No', x: MARGIN_X + 8, y: textY, size: 7.8, bold: true, color: COLORS.white });
  drawText(ops, {
    text: 'Nomor Pesanan & Resi',
    x: MARGIN_X + 32,
    y: textY,
    size: 7.8,
    bold: true,
    color: COLORS.white,
  });
  drawText(ops, {
    text: 'Jenis Selisih',
    x: MARGIN_X + 190,
    y: textY,
    size: 7.8,
    bold: true,
    color: COLORS.white,
  });
  drawText(ops, {
    text: 'Batas SLA',
    x: MARGIN_X + 346,
    y: textY,
    size: 7.8,
    bold: true,
    color: COLORS.white,
  });
  drawRightText(ops, {
    text: 'Nominal Klaim',
    rightX: MARGIN_X + CONTENT_W - 10,
    y: textY,
    size: 7.8,
    bold: true,
    color: COLORS.white,
  });
  return bottomY;
}

function drawRunningHeader(ops, ticketId) {
  const topY = 810;
  const h = 28;
  const bottomY = topY - h;
  fillRoundedRect(ops, MARGIN_X, bottomY, CONTENT_W, h, 4, COLORS.espresso);
  drawRekonLogo(ops, MARGIN_X + 8, topY - 5, 18);
  drawText(ops, {
    text: 'REKONGUARD - Lanjutan Paket Bukti Banding',
    x: MARGIN_X + 34,
    y: bottomY + 10,
    size: 8.5,
    bold: true,
    color: COLORS.white,
  });
  drawRightText(ops, {
    text: `Tiket: ${ticketId}`,
    rightX: MARGIN_X + CONTENT_W - 10,
    y: bottomY + 10,
    size: 8,
    bold: true,
    color: COLORS.sandText,
  });
  return bottomY - 14;
}

/**
 * Pure Node.js PDF 1.4 Generator (zero external dependencies).
 * Produces a multi-page executive PDF Evidence & Dispute Package with native vector logo & exact xref offsets.
 */
export function generateDisputePdf({
  ticketId,
  storeName,
  auditPeriod,
  approver,
  approvedAt,
  cases = [],
  totalClaimAmount = 0,
  note = '',
}) {
  const countsByLabel = new Map();
  for (const item of cases) {
    const label = getAnomalyLabel(item.type);
    countsByLabel.set(label, (countsByLabel.get(label) || 0) + 1);
  }
  const categorySummaryText =
    Array.from(countsByLabel.entries())
      .map(([label, count]) => `${label}: ${count}`)
      .join('   |   ') || '-';

  const issuedDate = sanitizeAscii(String(approvedAt || '')).slice(0, 10) || '-';
  const safeStore = sanitizeAscii(storeName || 'Toko Marketplace');
  const safePeriod = sanitizeAscii(auditPeriod || '-');
  const safeApprover = sanitizeAscii(approver || 'Pemilik Toko');
  const safeNote = sanitizeAscii(note || '-');
  const safeTicket = sanitizeAscii(ticketId || 'RG-DSP');

  const pagesOps = [];
  let ops = [];

  // === PAGE 1 HEADER BANNER ===
  const bannerBottom = 738;
  const bannerH = 70;
  fillRoundedRect(ops, MARGIN_X, bannerBottom, CONTENT_W, bannerH, 6, COLORS.espresso);
  fillRect(ops, MARGIN_X, bannerBottom, CONTENT_W, 3.5, COLORS.terracotta);
  drawRekonLogo(ops, MARGIN_X + 14, bannerBottom + bannerH - 14, 42);

  drawText(ops, {
    text: 'REKONGUARD  |  AUDIT DANA MARKETPLACE',
    x: MARGIN_X + 68,
    y: bannerBottom + 48,
    size: 7.4,
    bold: true,
    color: COLORS.sandText,
  });
  drawText(ops, {
    text: 'PAKET BUKTI BANDING & REKONSILIASI DANA',
    x: MARGIN_X + 68,
    y: bannerBottom + 31,
    size: 12.2,
    bold: true,
    color: COLORS.white,
  });
  drawText(ops, {
    text: 'Dokumen Resmi Pengajuan Klaim Selisih Penjualan Marketplace',
    x: MARGIN_X + 68,
    y: bannerBottom + 16,
    size: 8.2,
    bold: false,
    color: COLORS.mutedLight,
  });

  drawRightText(ops, {
    text: 'NOMOR TIKET',
    rightX: MARGIN_X + CONTENT_W - 14,
    y: bannerBottom + 48,
    size: 6.8,
    bold: true,
    color: COLORS.mutedLabel,
  });
  drawRightText(ops, {
    text: safeTicket,
    rightX: MARGIN_X + CONTENT_W - 14,
    y: bannerBottom + 32,
    size: 10.2,
    bold: true,
    color: COLORS.white,
  });
  drawRightText(ops, {
    text: `Terbit: ${issuedDate}`,
    rightX: MARGIN_X + CONTENT_W - 14,
    y: bannerBottom + 16,
    size: 7.8,
    bold: false,
    color: COLORS.mutedLight,
  });

  // === METADATA CARD (LEFT) & TOTAL CLAIM CARD (RIGHT) ===
  const cardsTop = 724;
  const cardsH = 88;
  const cardsBottom = cardsTop - cardsH;
  const leftW = 346;
  const gap = 10;
  const rightX = MARGIN_X + leftW + gap;
  const rightW = CONTENT_W - leftW - gap; // 167

  fillRoundedRect(ops, MARGIN_X, cardsBottom, leftW, cardsH, 5, COLORS.tinted, COLORS.border, 0.75);
  const metaRows = [
    ['Nama Toko', safeStore],
    ['Periode Audit', safePeriod],
    ['Pemeriksa', safeApprover],
  ];
  let metaY = cardsTop - 18;
  for (const [k, v] of metaRows) {
    drawText(ops, { text: k, x: MARGIN_X + 12, y: metaY, size: 8, bold: true, color: COLORS.muted });
    drawText(ops, {
      text: `: ${v}`,
      x: MARGIN_X + 82,
      y: metaY,
      size: 8.4,
      bold: k === 'Nama Toko',
      color: COLORS.espresso,
    });
    metaY -= 15;
  }
  const noteLines = wrapText(safeNote, leftW - 96, 8, false).slice(0, 2);
  drawText(ops, { text: 'Catatan Audit', x: MARGIN_X + 12, y: metaY, size: 8, bold: true, color: COLORS.muted });
  noteLines.forEach((ln, idx) => {
    drawText(ops, {
      text: idx === 0 ? `: ${ln}` : `  ${ln}`,
      x: MARGIN_X + 82,
      y: metaY - idx * 11,
      size: 8,
      bold: false,
      color: COLORS.espresso,
    });
  });

  fillRoundedRect(ops, rightX, cardsBottom, rightW, cardsH, 5, COLORS.terracottaBg, COLORS.terracottaBorder, 0.75);
  fillRect(ops, rightX, cardsBottom + 4, 4, cardsH - 8, COLORS.terracotta);
  drawText(ops, {
    text: 'TOTAL KLAIM DIAJUKAN',
    x: rightX + 14,
    y: cardsTop - 18,
    size: 7.4,
    bold: true,
    color: COLORS.terracottaDark,
  });
  drawText(ops, {
    text: `Rp${formatIdr(totalClaimAmount)}`,
    x: rightX + 14,
    y: cardsTop - 40,
    size: 15,
    bold: true,
    color: COLORS.terracotta,
  });
  drawText(ops, {
    text: `${cases.length} pesanan disetujui`,
    x: rightX + 14,
    y: cardsTop - 57,
    size: 8.2,
    bold: false,
    color: COLORS.muted,
  });
  drawText(ops, {
    text: 'Status: Terverifikasi Pemilik',
    x: rightX + 14,
    y: cardsTop - 74,
    size: 7.5,
    bold: true,
    color: COLORS.success,
  });

  // === CATEGORY SUMMARY STRIP ===
  const summaryLines = wrapText(`Ringkasan Kategori: ${categorySummaryText}`, CONTENT_W - 24, 8, false);
  const stripH = 14 + summaryLines.length * 12;
  const stripTop = cardsBottom - 10;
  const stripBottom = stripTop - stripH;
  fillRoundedRect(ops, MARGIN_X, stripBottom, CONTENT_W, stripH, 4, COLORS.oat, COLORS.border, 0.5);
  summaryLines.forEach((ln, idx) => {
    drawText(ops, {
      text: ln,
      x: MARGIN_X + 12,
      y: stripTop - 14 - idx * 12,
      size: 8,
      bold: idx === 0,
      color: COLORS.espresso,
    });
  });

  // === STRUCTURED DISPUTE TABLE ===
  let cursorY = stripBottom - 20;
  drawText(ops, {
    text: `DAFTAR RINCIAN PESANAN YANG DIAJUKAN (${cases.length} PESANAN)`,
    x: MARGIN_X,
    y: cursorY,
    size: 9.2,
    bold: true,
    color: COLORS.espresso,
  });
  cursorY -= 8;
  cursorY = drawTableHeader(ops, cursorY);

  const pushPage = () => {
    pagesOps.push(ops);
    ops = [];
    cursorY = drawRunningHeader(ops, safeTicket);
  };

  cases.forEach((item, index) => {
    const friendlyLabel = getAnomalyLabel(item.type);
    const noteText = item.physicalVerificationNote
      ? `Catatan Gudang: ${sanitizeAscii(item.physicalVerificationNote)}`
      : '';
    const wrappedNote = noteText ? wrapText(noteText, 320, 7.3, false) : [];
    const rowH = 26 + (wrappedNote.length > 0 ? wrappedNote.length * 10 + 4 : 0);

    if (cursorY - rowH < MIN_CONTENT_Y + 24) {
      pushPage();
      cursorY = drawTableHeader(ops, cursorY);
    }

    const rowBottom = cursorY - rowH;
    const rowBg = index % 2 === 1 ? COLORS.tinted : COLORS.white;
    fillRect(ops, MARGIN_X, rowBottom, CONTENT_W, rowH, rowBg);
    drawLine(ops, MARGIN_X, rowBottom, MARGIN_X + CONTENT_W, rowBottom, COLORS.border, 0.5);

    const topTextY = cursorY - 11.5;
    drawText(ops, {
      text: String(index + 1),
      x: MARGIN_X + 8,
      y: topTextY,
      size: 8,
      bold: false,
      color: COLORS.muted,
    });

    drawText(ops, {
      text: sanitizeAscii(item.orderId || '-'),
      x: MARGIN_X + 32,
      y: topTextY,
      size: 8.2,
      bold: true,
      color: COLORS.espresso,
    });
    drawText(ops, {
      text: `${sanitizeAscii(item.trackingNumber || '-')} | ${sanitizeAscii(item.courier || '-')}`,
      x: MARGIN_X + 32,
      y: topTextY - 10,
      size: 7.2,
      bold: false,
      color: COLORS.muted,
    });

    const dotColor = TYPE_DOT_COLOR[item.type] || COLORS.muted;
    drawCircle(ops, MARGIN_X + 193, topTextY + 2.5, 2.5, dotColor);
    drawText(ops, {
      text: friendlyLabel,
      x: MARGIN_X + 200,
      y: topTextY,
      size: 8.1,
      bold: true,
      color: COLORS.espresso,
    });

    drawText(ops, {
      text: sanitizeAscii(item.slaDeadline || '-'),
      x: MARGIN_X + 346,
      y: topTextY,
      size: 8,
      bold: false,
      color: COLORS.muted,
    });

    drawRightText(ops, {
      text: `Rp${formatIdr(item.claimAmount)}`,
      rightX: MARGIN_X + CONTENT_W - 10,
      y: topTextY,
      size: 8.4,
      bold: true,
      color: COLORS.espresso,
    });

    if (wrappedNote.length > 0) {
      wrappedNote.forEach((nLine, nIdx) => {
        drawText(ops, {
          text: nLine,
          x: MARGIN_X + 32,
          y: topTextY - 21 - nIdx * 10,
          size: 7.3,
          bold: false,
          color: COLORS.warning,
        });
      });
    }

    cursorY = rowBottom;
  });

  // Table Total Row
  const totalRowH = 24;
  if (cursorY - totalRowH < MIN_CONTENT_Y) {
    pushPage();
  }
  const totalRowBottom = cursorY - totalRowH;
  fillRect(ops, MARGIN_X, totalRowBottom, CONTENT_W, totalRowH, COLORS.oat);
  drawLine(ops, MARGIN_X, totalRowBottom, MARGIN_X + CONTENT_W, totalRowBottom, COLORS.border, 0.75);
  drawText(ops, {
    text: `TOTAL KLAIM (${cases.length} PESANAN DISETUJUI)`,
    x: MARGIN_X + 32,
    y: totalRowBottom + 8,
    size: 8.4,
    bold: true,
    color: COLORS.espresso,
  });
  drawRightText(ops, {
    text: `Rp${formatIdr(totalClaimAmount)}`,
    rightX: MARGIN_X + CONTENT_W - 10,
    y: totalRowBottom + 8,
    size: 9.2,
    bold: true,
    color: COLORS.terracotta,
  });
  cursorY = totalRowBottom - 18;

  // === FORMAL APPEAL LETTER CARD ===
  const letterText =
    `Dengan hormat, kami dari ${safeStore} mengajukan peninjauan ulang dan pengembalian dana ` +
    `sebesar Rp${formatIdr(totalClaimAmount)} atas ${cases.length} pesanan yang mengalami selisih ` +
    `ongkir, potongan biaya, pencairan tertahan, atau retur pada periode ${safePeriod}. ` +
    `Seluruh rincian di atas telah melalui pemeriksaan fisik dan siap ditindaklanjuti sesuai nomor tiket ${safeTicket}.`;
  const letterLines = wrapText(letterText, CONTENT_W - 32, 8.5, false);
  const letterBoxH = 56 + letterLines.length * 12.5;

  if (cursorY - letterBoxH < MIN_CONTENT_Y) {
    pushPage();
  }

  const letterBottom = cursorY - letterBoxH;
  fillRoundedRect(ops, MARGIN_X, letterBottom, CONTENT_W, letterBoxH, 5, COLORS.white, COLORS.border, 0.75);
  fillRect(ops, MARGIN_X, letterBottom + 4, 3.5, letterBoxH - 8, COLORS.terracotta);

  drawText(ops, {
    text: 'DRAF SURAT BANDING RESMI (SIAP UNGGAH SELLER CENTER)',
    x: MARGIN_X + 14,
    y: cursorY - 18,
    size: 8.8,
    bold: true,
    color: COLORS.espresso,
  });

  letterLines.forEach((ln, idx) => {
    drawText(ops, {
      text: ln,
      x: MARGIN_X + 14,
      y: cursorY - 35 - idx * 12.5,
      size: 8.5,
      bold: false,
      color: COLORS.espresso,
    });
  });

  drawLine(
    ops,
    MARGIN_X + 14,
    letterBottom + 22,
    MARGIN_X + CONTENT_W - 14,
    letterBottom + 22,
    COLORS.border,
    0.5
  );
  drawText(ops, {
    text: `Diotorisasi oleh: ${safeApprover}`,
    x: MARGIN_X + 14,
    y: letterBottom + 9,
    size: 7.8,
    bold: true,
    color: COLORS.muted,
  });
  drawRightText(ops, {
    text: `Tiket: ${safeTicket}  |  Terbit: ${issuedDate}`,
    rightX: MARGIN_X + CONTENT_W - 14,
    y: letterBottom + 9,
    size: 7.8,
    bold: false,
    color: COLORS.muted,
  });

  pagesOps.push(ops);

  // === ADD FOOTERS TO EVERY PAGE & BUILD MULTI-PAGE PDF 1.4 ===
  const totalPages = pagesOps.length;
  const pageStreams = pagesOps.map((pOps, idx) => {
    drawLine(pOps, MARGIN_X, 42, MARGIN_X + CONTENT_W, 42, COLORS.border, 0.5);
    drawText(pOps, {
      text: 'Dihasilkan secara deterministik oleh RekonGuard (Tim prikitiw - IPB 2026)',
      x: MARGIN_X,
      y: 29,
      size: 7.3,
      bold: false,
      color: COLORS.muted,
    });
    drawRightText(pOps, {
      text: `Halaman ${idx + 1} dari ${totalPages}`,
      rightX: MARGIN_X + CONTENT_W,
      y: 29,
      size: 7.3,
      bold: true,
      color: COLORS.muted,
    });
    return pOps.join('\n');
  });

  const pageObjectIds = pageStreams.map((_, idx) => 5 + idx * 2);
  const objects = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${totalPages} >>\nendobj\n`,
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`,
  ];

  pageStreams.forEach((stream, idx) => {
    const pageObjId = 5 + idx * 2;
    const contentObjId = pageObjId + 1;
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents ${contentObjId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>\nendobj\n`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  const chunks = ['%PDF-1.4\n'];
  const offsets = [0];
  let byteOffset = Buffer.byteLength(chunks[0], 'latin1');

  for (const obj of objects) {
    offsets.push(byteOffset);
    chunks.push(obj);
    byteOffset += Buffer.byteLength(obj, 'latin1');
  }

  const xrefStart = byteOffset;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i <= objects.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  const pdfString = chunks.join('') + xrefLines.join('') + trailer;

  return Buffer.from(pdfString, 'latin1');
}
