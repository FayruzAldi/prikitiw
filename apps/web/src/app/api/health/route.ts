import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { getRekonRuntime } from '@/server/rekonRuntime';

export async function GET() {
  const db = getDb();
  const { orchestrator, store } = getRekonRuntime();

  return NextResponse.json({
    ok: true,
    service: 'RekonGuard Unified Full-Stack (Next.js + @prikitiw/agent-core)',
    storageMode: db ? 'postgres' : 'in-memory-demo',
    activeRuns: orchestrator.runs.size,
    committedDisputes: store.disputeLedger.length,
    generatedPdfs: store.generatedPdfs.length,
    timestamp: new Date().toISOString(),
  });
}
