import { formatIdr } from './reconciliationEngine.js';

/**
 * Pure Node.js PDF 1.4 Generator (zero external dependencies).
 * Produces an authentic, valid PDF Evidence & Dispute Package with exact xref byte offsets.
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
  const lines = [
    { text: 'PAKET BUKTI BANDING & REKONSILIASI DANA - RekonGuard', bold: true, size: 13 },
    { text: '------------------------------------------------------------------------', bold: false, size: 9 },
    { text: `Nomor Tiket   : ${ticketId}`, bold: true, size: 10 },
    { text: `Nama Toko     : ${storeName}`, bold: false, size: 10 },
    { text: `Periode Audit : ${auditPeriod}`, bold: false, size: 10 },
    { text: `Diotorisasi   : ${approver} (${approvedAt})`, bold: false, size: 10 },
    { text: `Catatan Audit : ${note || '-'}`, bold: false, size: 10 },
    { text: `Total Klaim   : Rp${formatIdr(totalClaimAmount)} (${cases.length} kasus disetujui)`, bold: true, size: 11 },
    { text: ' ', bold: false, size: 8 },
    { text: 'DAFTAR RINCIAN SENGKETA YANG DISETUJUI:', bold: true, size: 10 },
  ];

  const maxListedCases = 22;
  cases.slice(0, maxListedCases).forEach((item, index) => {
    const physicalNote = item.physicalVerificationNote ? ` | Fisik: ${item.physicalVerificationNote}` : '';
    lines.push({
      text: `${index + 1}. [${item.type}] ${item.orderId} (${item.trackingNumber || '-'}) - Rp${formatIdr(
        item.claimAmount
      )} | SLA: ${item.slaDeadline}${physicalNote}`,
      bold: false,
      size: 8.5,
    });
  });

  if (cases.length > maxListedCases) {
    lines.push({
      text: `... dan ${cases.length - maxListedCases} kasus lainnya terlampir pada ledger JSON/CSV.`,
      bold: false,
      size: 8.5,
    });
  }

  lines.push({ text: ' ', bold: false, size: 8 });
  lines.push({ text: 'DRAF SURAT BANDING RESMI (SIAP UNGGAH SELLER CENTER):', bold: true, size: 10 });
  lines.push({
    text: `Dengan hormat, kami dari ${storeName} mengajukan peninjauan ulang & pengembalian dana sebesar`,
    bold: false,
    size: 9,
  });
  lines.push({
    text: `Rp${formatIdr(totalClaimAmount)} atas ${cases.length} pesanan yang mengalami selisih potongan/retur pada periode ${auditPeriod}.`,
    bold: false,
    size: 9,
  });

  const streamOps = ['BT'];
  let y = 790;
  for (const line of lines) {
    if (y < 55) break;
    const fontName = line.bold ? '/F2' : '/F1';
    streamOps.push(`${fontName} ${line.size} Tf`);
    streamOps.push(`1 0 0 1 42 ${y} Tm`);
    streamOps.push(`(${escapePdfText(line.text)}) Tj`);
    y -= line.size + 5;
  }
  streamOps.push('ET');
  const contentStream = streamOps.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'latin1')} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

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

function escapePdfText(text) {
  return String(text ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .slice(0, 115);
}
