import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getRekonRuntime } from '@/server/rekonRuntime';

const DecisionSchema = z.object({
  runId: z.string().min(1),
  decision: z.enum(['APPROVE', 'REJECT']),
  actor: z.string().min(1).optional().default('Admin Keuangan'),
  excludedOrderIds: z.array(z.string()).optional().default([]),
  editedAmounts: z.record(z.string(), z.number()).optional().default({}),
  physicalVerificationNotes: z.record(z.string(), z.string()).optional().default({}),
  approvalNote: z.string().optional().default(''),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ approvalId: string }> }
) {
  try {
    const { approvalId } = await context.params;
    const body = await request.json();
    const parsed = DecisionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Payload keputusan tidak valid', issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      runId,
      decision,
      actor,
      excludedOrderIds,
      editedAmounts,
      physicalVerificationNotes,
      approvalNote,
    } = parsed.data;

    const { orchestrator, store } = getRekonRuntime();

    const run = await orchestrator.resumeAfterDecision({
      runId,
      approvalId,
      decision,
      actor,
      editedArgs:
        decision === 'APPROVE'
          ? {
              excludedOrderIds,
              editedAmounts,
              physicalVerificationNotes,
              approver: actor,
              approvalNote,
            }
          : null,
      note: approvalNote,
    });

    const commitStep = run.steps.find((s) => s.toolName === 'commit_dispute_and_journal');
    const step5Output = (commitStep?.output ?? run.stepOutputs?.['step-5']) as
      | Record<string, unknown>
      | undefined;
    const ticketId = typeof step5Output?.ticketId === 'string' ? step5Output.ticketId : null;
    const journalEntry = ticketId
      ? store.adjustmentJournals.find((j) => j.ticketId === ticketId) ?? null
      : null;

    return NextResponse.json({
      ok: true,
      run,
      ticketId,
      pdfDownloadUrl: ticketId ? `/api/disputes/${ticketId}/pdf` : null,
      journalEntry,
      webhookReceipt: step5Output?.webhookReceipt ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Gagal memproses keputusan' },
      { status: 400 }
    );
  }
}
