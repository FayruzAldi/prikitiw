import { NextResponse } from 'next/server';
import { getRekonRuntime } from '@/server/rekonRuntime';

export async function GET(
  _request: Request,
  context: { params: Promise<{ ticketId: string }> }
) {
  const { ticketId } = await context.params;
  const { store } = getRekonRuntime();
  const pdfRecord = store.generatedPdfs.find((p) => p.ticketId === ticketId);

  if (!pdfRecord) {
    return NextResponse.json(
      { ok: false, error: `PDF untuk tiket "${ticketId}" tidak ditemukan.` },
      { status: 404 }
    );
  }

  const buffer = Buffer.from(pdfRecord.pdfBase64, 'base64');
  return new Response(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${pdfRecord.fileName}"`,
      'Content-Length': String(buffer.byteLength),
    },
  });
}
