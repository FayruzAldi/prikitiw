import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { AgentRun, RekonStore } from '@prikitiw/agent-core';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  adjustmentJournals,
  auditLogs,
  disputeCases,
  disputeTickets,
  reconciliationBatches,
} from '@/db/schema';
import { buildMarketplaceChatDraft } from '@/lib/disputeDraft';
import { getRekonRuntime, type MockWebhookEntry } from '@/server/rekonRuntime';

function resolveExistingDir(relativePaths: string[]): string {
  for (const rel of relativePaths) {
    const candidate = resolve(process.cwd(), rel);
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(`Directory not found in candidates: ${relativePaths.join(', ')}`);
}

export const rekonRepository = {
  getStore(): RekonStore {
    return getRekonRuntime().store;
  },

  getOrchestrator() {
    return getRekonRuntime().orchestrator;
  },

  getApprovalGate() {
    return getRekonRuntime().approvalGate;
  },

  getWebhookInbox(): MockWebhookEntry[] {
    return getRekonRuntime().mockWebhookInbox;
  },

  resolveSampleDir(): string {
    return resolveExistingDir([
      'packages/agent-core/data/sample-week-w49',
      '../../packages/agent-core/data/sample-week-w49',
      '../packages/agent-core/data/sample-week-w49',
    ]);
  },

  resolveTestCsvDir(): string {
    return resolveExistingDir(['test-csv', '../../test-csv', '../test-csv']);
  },

  readCsvFile(dir: string, filename: string): string {
    return readFileSync(join(dir, filename), 'utf8');
  },

  listRuns({ page, limit, status }: { page: number; limit: number; status?: string }) {
    const { orchestrator } = getRekonRuntime();
    let items = Array.from(orchestrator.runs.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    if (status) {
      items = items.filter((r) => r.status === status);
    }
    const total = items.length;
    const start = (page - 1) * limit;
    return {
      items: items.slice(start, start + limit),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  },

  listDisputes({ page, limit }: { page: number; limit: number }) {
    const { store } = getRekonRuntime();
    const all = [...store.disputeLedger].reverse();
    const total = all.length;
    const start = (page - 1) * limit;
    return {
      items: all.slice(start, start + limit),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  },

  getPdfByTicket(ticketId: string) {
    const { store } = getRekonRuntime();
    return store.generatedPdfs.find((p) => p.ticketId === ticketId) ?? null;
  },

  getJournalByTicket(ticketId: string) {
    const { store } = getRekonRuntime();
    return store.adjustmentJournals.find((j) => j.ticketId === ticketId) ?? null;
  },

  async listDisputesFromDb({ page, limit }: { page: number; limit: number }) {
    const db = getDb();
    if (!db) return null;

    const [ticketRows, journalRows, caseRows] = await Promise.all([
      db.select().from(disputeTickets).orderBy(desc(disputeTickets.createdAt)).limit(50),
      db.select().from(adjustmentJournals).orderBy(desc(adjustmentJournals.postedAt)).limit(50),
      db.select().from(disputeCases).orderBy(desc(disputeCases.committedAt)).limit(250),
    ]);

    const total = caseRows.length;
    const start = (page - 1) * limit;
    const items = caseRows.slice(start, start + limit).map((c) => ({
      ticketId: c.ticketId,
      orderId: c.orderId,
      type: c.type,
      claimAmount: c.claimAmount,
      physicalVerificationNote: c.physicalVerificationNote ?? undefined,
    }));

    const journals = journalRows.map((j) => ({
      journalId: j.journalId,
      ticketId: j.ticketId,
      postedAt: j.postedAt.toISOString(),
      postedBy: j.postedBy,
      totalDebit: j.amountRp,
      totalCredit: j.amountRp,
      lines: [
        { account: j.debitAccount, debit: j.amountRp, credit: 0 },
        { account: j.creditAccount, debit: 0, credit: j.amountRp },
      ],
    }));

    const pdfs = ticketRows.map((t) => ({
      ticketId: t.ticketId,
      fileName: t.pdfFileName,
      byteLength: Buffer.byteLength(t.pdfBase64, 'base64'),
      storeName: t.storeName,
      auditPeriod: t.auditPeriod,
      approver: t.approver,
      totalClaimRp: t.totalClaimRp,
      caseCount: t.caseCount,
      chatDraft: t.chatDraft,
      createdAt: t.createdAt.toISOString(),
      downloadUrl: `/api/v1/disputes/${t.ticketId}/pdf`,
    }));

    return {
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      journals,
      pdfs,
    };
  },

  async getPdfByTicketFromDb(ticketId: string) {
    const db = getDb();
    if (!db) return null;
    const rows = await db
      .select()
      .from(disputeTickets)
      .where(eq(disputeTickets.ticketId, ticketId))
      .limit(1);
    const row = rows[0];
    if (!row) return null;
    return {
      ticketId: row.ticketId,
      fileName: row.pdfFileName,
      pdfBase64: row.pdfBase64,
    };
  },

  /**
   * PostgreSQL write-through inside a DB transaction when DATABASE_URL is configured.
   */
  async persistRunToPostgresIfConfigured(run: AgentRun, chatDraft?: string) {
    const db = getDb();
    if (!db) return;

    const reconcileStep = run.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
    const summary = (reconcileStep?.output as { summary?: Record<string, number> } | undefined)
      ?.summary;
    const storeName = String(run.context?.storeName ?? 'Toko Omnichannel');
    const auditPeriod = String(run.context?.auditPeriod ?? '-');

    await db.transaction(async (tx) => {
      await tx
        .insert(reconciliationBatches)
        .values({
          runId: run.runId,
          storeName,
          auditPeriod,
          totalOrders: Number(summary?.totalOrdersScanned ?? 0),
          totalAnomalies: Number(summary?.totalAnomalies ?? 0),
          totalLossRp: Number(summary?.totalPotentialLossRp ?? 0),
          status: run.status,
        })
        .onConflictDoUpdate({
          target: reconciliationBatches.runId,
          set: { status: run.status },
        });

      const lastEvent = run.auditLog[run.auditLog.length - 1];
      if (lastEvent) {
        await tx.insert(auditLogs).values({
          runId: run.runId,
          seq: lastEvent.seq,
          eventType: lastEvent.eventType,
          detailsJson: lastEvent.details,
        });
      }

      if (run.status === 'COMPLETED') {
        const commitStep = run.steps.find((s) => s.toolName === 'commit_dispute_and_journal');
        const ticketId = (commitStep?.output as { ticketId?: string } | undefined)?.ticketId;
        if (ticketId) {
          const journal = this.getJournalByTicket(ticketId);
          if (journal) {
            await tx
              .insert(adjustmentJournals)
              .values({
                journalId: journal.journalId,
                ticketId: journal.ticketId,
                debitAccount: journal.lines[0]?.account ?? '1140 - Piutang Klaim Marketplace',
                creditAccount: journal.lines[1]?.account ?? '4200 - Pemulihan Potongan & Ongkir',
                amountRp: journal.totalDebit,
                postedBy: journal.postedBy,
              })
              .onConflictDoNothing();
          }

          const committed = this.getStore().disputeLedger.filter((d) => d.ticketId === ticketId);
          if (committed.length > 0) {
            await tx.insert(disputeCases).values(
              committed.map((c) => ({
                ticketId,
                orderId: String(c.orderId ?? ''),
                type: String(c.type ?? ''),
                claimAmount: Number(c.claimAmount ?? 0),
                physicalVerificationNote: String(c.physicalVerificationNote ?? ''),
              }))
            );
          }

          const pdfRecord = this.getPdfByTicket(ticketId);
          if (pdfRecord) {
            const totalClaimRp = committed.reduce(
              (sum, c) => sum + Number(c.claimAmount ?? 0),
              0
            );
            const resolvedDraft =
              chatDraft ??
              buildMarketplaceChatDraft({
                ticketId,
                storeName,
                auditPeriod,
                totalClaimAmount: totalClaimRp,
                cases: committed.map((c) => ({
                  orderId: String(c.orderId ?? ''),
                  type: String(c.type ?? ''),
                  claimAmount: Number(c.claimAmount ?? 0),
                  physicalVerificationNote: c.physicalVerificationNote
                    ? String(c.physicalVerificationNote)
                    : undefined,
                })),
              });

            await tx
              .insert(disputeTickets)
              .values({
                ticketId,
                runId: run.runId,
                storeName,
                auditPeriod,
                approver: journal?.postedBy ?? String(run.actor ?? 'Pemilik Toko'),
                totalClaimRp,
                caseCount: committed.length,
                pdfFileName: pdfRecord.fileName,
                pdfBase64: pdfRecord.pdfBase64,
                chatDraft: resolvedDraft,
              })
              .onConflictDoUpdate({
                target: disputeTickets.ticketId,
                set: {
                  totalClaimRp,
                  caseCount: committed.length,
                  pdfFileName: pdfRecord.fileName,
                  pdfBase64: pdfRecord.pdfBase64,
                  chatDraft: resolvedDraft,
                },
              });
          }
        }
      }
    });
  },
};
