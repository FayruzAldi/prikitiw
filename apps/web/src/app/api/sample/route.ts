import { NextResponse } from 'next/server';
import { loadSampleWeekCsvs } from '@/server/rekonRuntime';

export async function GET() {
  try {
    const sample = loadSampleWeekCsvs();
    return NextResponse.json({
      ok: true,
      storeName: sample.storeName,
      auditPeriod: sample.auditPeriod,
      orderRowCount: sample.orderCsv.trim().split(/\r?\n/).length - 1,
      settlementRowCount: sample.settlementCsv.trim().split(/\r?\n/).length - 1,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Failed to load sample CSV' },
      { status: 500 }
    );
  }
}
