import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { AgentRun, RekonStore } from '@prikitiw/agent-core';
import { getDb } from '@/db';
import {
  adjustmentJournals,
  auditLogs,
  disputeCases,
  reconciliationBatches,
} from '@/db/schema';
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
    return resolveExistingDir([
      'test-csv',
      '../../test-csv',
      '../test-csv',
    ]);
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

  /**
   * Optional PostgreSQL write-through inside a DB transaction when DATABASE_URL is configured.
   */
  async persistRunToPostgresIfConfigured(run: AgentRun) {
    const db = getDb();
    if (!db) return;

    const reconcileStep = run.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
    const summary = (reconcileStep?.output as { summary?: Record<string, number> } | undefined)
      ?.summary;

    await db.transaction(async (tx) => {
      await tx
        .insert(reconciliationBatches)
        .values({
          runId: run.runId,
          storeName: String(run.context?.storeName ?? 'Toko Omnichannel'),
          auditPeriod: String(run.context?.auditPeriod ?? '-'),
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
        }
      }
    });
  },
};
