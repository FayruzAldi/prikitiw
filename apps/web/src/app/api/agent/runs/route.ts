import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getRekonRuntime, loadSampleWeekCsvs } from '@/server/rekonRuntime';

const StartRunSchema = z.object({
  useSample: z.boolean().optional().default(false),
  storeName: z.string().min(1).optional(),
  auditPeriod: z.string().min(1).optional(),
  goal: z.string().min(1).optional(),
  actor: z.string().min(1).optional(),
  orderCsv: z.string().optional(),
  settlementCsv: z.string().optional(),
  auditReferenceDate: z.string().optional(),
});

export async function GET() {
  const { orchestrator } = getRekonRuntime();
  const runs = Array.from(orchestrator.runs.values()).map((r) => ({
    runId: r.runId,
    goal: r.goal,
    status: r.status,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));
  return NextResponse.json({ ok: true, runs });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = StartRunSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Payload tidak valid', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const sample = input.useSample ? loadSampleWeekCsvs() : null;

    const orderCsv = sample ? sample.orderCsv : input.orderCsv;
    const settlementCsv = sample ? sample.settlementCsv : input.settlementCsv;

    if (!orderCsv || !settlementCsv) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Order CSV dan Settlement CSV wajib diisi (atau aktifkan useSample: true).',
        },
        { status: 400 }
      );
    }

    const storeName = input.storeName ?? sample?.storeName ?? 'Toko Omnichannel';
    const auditPeriod = input.auditPeriod ?? sample?.auditPeriod ?? 'Periode Berjalan';
    const { orchestrator } = getRekonRuntime();

    const run = await orchestrator.startRun({
      goal: input.goal ?? `Audit rekonsiliasi dana ${storeName} (${auditPeriod})`,
      actor: input.actor ?? 'Admin Keuangan',
      context: {
        storeName,
        auditPeriod,
        orderCsv,
        settlementCsv,
        reconcileConfig: {
          auditReferenceDate: input.auditReferenceDate ?? '2026-12-10',
        },
      },
    });

    return NextResponse.json({ ok: true, run }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
