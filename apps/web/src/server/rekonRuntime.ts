import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  createRekonGuardOrchestrator,
  createRekonGuardStore,
  type AgentOrchestrator,
  type ApprovalGate,
  type RekonStore,
} from '@prikitiw/agent-core';

export interface MockWebhookEntry {
  receiptId: string;
  dispatchedAt: string;
  mode: string;
  status: number;
  payload: Record<string, unknown>;
}

interface RekonRuntime {
  orchestrator: AgentOrchestrator;
  approvalGate: ApprovalGate;
  store: RekonStore;
  mockWebhookInbox: MockWebhookEntry[];
}

const globalForRuntime = globalThis as unknown as {
  __rekonGuardRuntime?: RekonRuntime;
};

/**
 * Resolve the 180-order synthetic CSV dataset directory safely
 * whether running from monorepo root or from apps/web (including Vercel serverless).
 */
export function resolveSampleDataDir(): string {
  const candidates = [
    resolve(process.cwd(), 'packages/agent-core/data/sample-week-w49'),
    resolve(process.cwd(), '../../packages/agent-core/data/sample-week-w49'),
    resolve(process.cwd(), '../packages/agent-core/data/sample-week-w49'),
  ];

  for (const dir of candidates) {
    if (existsSync(join(dir, 'order_report_shopee_w49.csv'))) {
      return dir;
    }
  }

  throw new Error(
    `Sample CSV dataset not found. Checked: ${candidates.join(', ')}`
  );
}

export function loadSampleWeekCsvs() {
  const dir = resolveSampleDataDir();
  return {
    storeName: 'Langkah Lokal Bandung',
    auditPeriod: '1-7 Des 2026',
    orderCsv: readFileSync(join(dir, 'order_report_shopee_w49.csv'), 'utf8'),
    settlementCsv: readFileSync(join(dir, 'settlement_report_shopee_w49.csv'), 'utf8'),
  };
}

export function getRekonRuntime(): RekonRuntime {
  if (!globalForRuntime.__rekonGuardRuntime) {
    const store = createRekonGuardStore();
    const mockWebhookInbox: MockWebhookEntry[] = [];

    const { orchestrator, approvalGate } = createRekonGuardOrchestrator({
      store,
      geminiApiKey: process.env.GEMINI_API_KEY ?? '',
      allowFallback: process.env.AGENT_OFFLINE_FALLBACK !== 'false',
      webhookSender: async (payload) => {
        const receiptId = `RCP-${String(payload.ticketId ?? 'TICKET')}-${mockWebhookInbox.length + 1}`;
        const dispatchedAt = new Date().toISOString();
        const entry: MockWebhookEntry = {
          receiptId,
          dispatchedAt,
          mode: 'integrated-mock-webhook',
          status: 200,
          payload,
        };
        mockWebhookInbox.unshift(entry);
        return {
          mode: entry.mode,
          status: entry.status,
          receiptId: entry.receiptId,
          dispatchedAt: entry.dispatchedAt,
        };
      },
    });

    globalForRuntime.__rekonGuardRuntime = {
      orchestrator,
      approvalGate,
      store,
      mockWebhookInbox,
    };
  }

  return globalForRuntime.__rekonGuardRuntime;
}
