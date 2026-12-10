import { NextResponse } from 'next/server';
import { getRekonRuntime } from '@/server/rekonRuntime';

export async function GET(
  _request: Request,
  context: { params: Promise<{ runId: string }> }
) {
  const { runId } = await context.params;
  const { orchestrator } = getRekonRuntime();
  const run = orchestrator.getRun(runId);

  if (!run) {
    return NextResponse.json({ ok: false, error: `Run "${runId}" tidak ditemukan.` }, { status: 404 });
  }

  return NextResponse.json({ ok: true, run });
}
