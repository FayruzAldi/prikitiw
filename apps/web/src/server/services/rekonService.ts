import { join } from 'node:path';
import type { RekonAnomaly } from '@prikitiw/agent-core';
import { getDb } from '@/db';
import { buildMarketplaceChatDraft } from '@/lib/disputeDraft';
import { ConflictError, NotFoundError, ValidationError } from '@/server/http/apiResponse';
import { rekonRepository } from '@/server/repositories/rekonRepository';
import type { PresetId } from '@/server/validators/rekonSchemas';

export interface PresetDescriptor {
  id: PresetId;
  label: string;
  subtitle: string;
  storeName: string;
  auditPeriod: string;
  expectedOrders: number;
  expectedAnomalies: number;
}

const PRESET_METADATA: PresetDescriptor[] = [
  {
    id: 'sample-w49',
    label: 'Demo Utama 180 Resi',
    subtitle: 'Shopee W49 • 20 anomali + retur kritis',
    storeName: 'Langkah Lokal Bandung',
    auditPeriod: '1-7 Des 2026',
    expectedOrders: 180,
    expectedAnomalies: 20,
  },
  {
    id: 'quick-25',
    label: 'Uji Cepat 25 Resi',
    subtitle: 'Shopee cepat • 6 anomali',
    storeName: 'Toko Cepat Bandung',
    auditPeriod: '2-7 Des 2026',
    expectedOrders: 25,
    expectedAnomalies: 6,
  },
  {
    id: 'tiktok-en',
    label: 'Header Inggris 15 Resi',
    subtitle: 'TikTok Shop EN • 4 anomali',
    storeName: 'Urban Wear TikTok Shop',
    auditPeriod: '2-7 Des 2026',
    expectedOrders: 15,
    expectedAnomalies: 4,
  },
  {
    id: 'clean-10',
    label: 'Data Bersih 10 Resi',
    subtitle: '0 anomali • lewati HITL otomatis',
    storeName: 'Kopi Bersih Nusantara',
    auditPeriod: '2-6 Des 2026',
    expectedOrders: 10,
    expectedAnomalies: 0,
  },
];

function loadPresetCsvs(presetId: PresetId) {
  if (presetId === 'sample-w49') {
    const dir = rekonRepository.resolveSampleDir();
    return {
      orderCsv: rekonRepository.readCsvFile(dir, 'order_report_shopee_w49.csv'),
      settlementCsv: rekonRepository.readCsvFile(dir, 'settlement_report_shopee_w49.csv'),
    };
  }

  const testDir = rekonRepository.resolveTestCsvDir();
  if (presetId === 'quick-25') {
    const sub = join(testDir, '01-quick-test-25-orders');
    return {
      orderCsv: rekonRepository.readCsvFile(sub, 'order_report_quick.csv'),
      settlementCsv: rekonRepository.readCsvFile(sub, 'settlement_report_quick.csv'),
    };
  }
  if (presetId === 'tiktok-en') {
    const sub = join(testDir, '02-tiktok-english-headers');
    return {
      orderCsv: rekonRepository.readCsvFile(sub, 'order_report_tiktok_en.csv'),
      settlementCsv: rekonRepository.readCsvFile(sub, 'settlement_report_tiktok_en.csv'),
    };
  }

  const cleanSub = join(testDir, '03-clean-no-anomalies');
  return {
    orderCsv: rekonRepository.readCsvFile(cleanSub, 'order_report_clean.csv'),
    settlementCsv: rekonRepository.readCsvFile(cleanSub, 'settlement_report_clean.csv'),
  };
}

export const rekonService = {
  getHealth() {
    const db = getDb();
    const store = rekonRepository.getStore();
    const orchestrator = rekonRepository.getOrchestrator();

    return {
      service: 'RekonGuard Unified Full-Stack (Next.js + @prikitiw/agent-core)',
      version: '1.0.0',
      storageMode: db ? 'postgres' : 'in-memory-demo',
      activeRuns: orchestrator.runs.size,
      committedDisputes: store.disputeLedger.length,
      generatedPdfs: store.generatedPdfs.length,
      webhookDispatches: store.webhookReceipts.length,
    };
  },

  listPresets() {
    return { presets: PRESET_METADATA };
  },

  listRuns(params: { page: number; limit: number; status?: string }) {
    return rekonRepository.listRuns(params);
  },

  getRunOrThrow(runId: string) {
    const run = rekonRepository.getOrchestrator().getRun(runId);
    if (!run) {
      throw new NotFoundError(`Run "${runId}" tidak ditemukan.`);
    }
    return { run };
  },

  async startAuditRun(input: {
    presetId?: PresetId;
    useSample?: boolean;
    storeName?: string;
    auditPeriod?: string;
    goal?: string;
    actor?: string;
    orderCsv?: string;
    settlementCsv?: string;
    auditReferenceDate?: string;
  }) {
    const chosenPreset: PresetId | undefined =
      input.presetId ?? (input.useSample ? 'sample-w49' : undefined);

    const presetMeta = chosenPreset
      ? PRESET_METADATA.find((p) => p.id === chosenPreset)
      : undefined;
    const presetCsvs = chosenPreset ? loadPresetCsvs(chosenPreset) : null;

    const orderCsv = presetCsvs ? presetCsvs.orderCsv : input.orderCsv;
    const settlementCsv = presetCsvs ? presetCsvs.settlementCsv : input.settlementCsv;

    if (!orderCsv || !settlementCsv) {
      throw new ValidationError(
        'Order CSV dan Settlement CSV wajib diisi, atau pilih salah satu preset demo.'
      );
    }

    const storeName = input.storeName ?? presetMeta?.storeName ?? 'Toko Omnichannel';
    const auditPeriod = input.auditPeriod ?? presetMeta?.auditPeriod ?? 'Periode Berjalan';
    const orchestrator = rekonRepository.getOrchestrator();

    const run = await orchestrator.startRun({
      goal: input.goal ?? `Audit rekonsiliasi dana ${storeName} (${auditPeriod})`,
      actor: input.actor ?? 'Admin Keuangan',
      context: {
        storeName,
        auditPeriod,
        presetId: chosenPreset ?? 'custom-upload',
        orderCsv,
        settlementCsv,
        reconcileConfig: {
          auditReferenceDate: input.auditReferenceDate ?? '2026-12-10',
        },
      },
    });

    await rekonRepository.persistRunToPostgresIfConfigured(run).catch((err) => {
      console.warn('[DB_WRITE_THROUGH_WARN]', err instanceof Error ? err.message : err);
    });

    return { run };
  },

  async submitApprovalDecision(
    approvalId: string,
    input: {
      runId: string;
      decision: 'APPROVE' | 'REJECT';
      actor: string;
      excludedOrderIds: string[];
      editedAmounts: Record<string, number>;
      physicalVerificationNotes: Record<string, string>;
      approvalNote: string;
      runSnapshot?: Record<string, unknown>;
    }
  ) {
    const orchestrator = rekonRepository.getOrchestrator();
    const approvalGate = rekonRepository.getApprovalGate();
    let existingRun = orchestrator.getRun(input.runId);

    // Rehydrate run & pending approval ticket across stateless serverless Lambda containers
    if (!existingRun && input.runSnapshot) {
      const snap = input.runSnapshot as unknown as import('@prikitiw/agent-core').AgentRun;
      if (
        snap &&
        snap.runId === input.runId &&
        snap.status === 'AWAITING_APPROVAL' &&
        snap.pendingApproval?.approvalId === approvalId
      ) {
        orchestrator.runs.set(input.runId, structuredClone(snap));
        approvalGate.tickets.set(approvalId, structuredClone(snap.pendingApproval));
        existingRun = orchestrator.getRun(input.runId);
      }
    }

    if (!existingRun) {
      throw new NotFoundError(`Run "${input.runId}" tidak ditemukan.`);
    }
    if (existingRun.status !== 'AWAITING_APPROVAL' || !existingRun.pendingApproval) {
      throw new ConflictError(
        `Run "${input.runId}" tidak sedang menunggu persetujuan (status: ${existingRun.status}).`
      );
    }
    if (existingRun.pendingApproval.approvalId !== approvalId) {
      throw new ConflictError(`Checkpoint "${approvalId}" sudah diputuskan atau tidak cocok.`);
    }

    const run = await orchestrator.resumeAfterDecision({
      runId: input.runId,
      approvalId,
      decision: input.decision,
      actor: input.actor,
      editedArgs:
        input.decision === 'APPROVE'
          ? {
              excludedOrderIds: input.excludedOrderIds,
              editedAmounts: input.editedAmounts,
              physicalVerificationNotes: input.physicalVerificationNotes,
              approver: input.actor,
              approvalNote: input.approvalNote,
            }
          : null,
      note: input.approvalNote,
    });

    const commitStep = run.steps.find((s) => s.toolName === 'commit_dispute_and_journal');
    const stepOutput = (commitStep?.output ?? run.stepOutputs?.['step-5']) as
      | Record<string, unknown>
      | undefined;
    const ticketId = typeof stepOutput?.ticketId === 'string' ? stepOutput.ticketId : null;
    const pdfRecord = ticketId ? rekonRepository.getPdfByTicket(ticketId) : null;
    const committedCases = ticketId
      ? rekonRepository.getStore().disputeLedger.filter((d) => d.ticketId === ticketId)
      : [];
    const journalEntry = ticketId ? rekonRepository.getJournalByTicket(ticketId) : null;
    const storeName = String(run.context?.storeName ?? 'Toko Omnichannel');
    const auditPeriod = String(run.context?.auditPeriod ?? '-');
    const chatDraft =
      ticketId && input.decision === 'APPROVE'
        ? buildMarketplaceChatDraft({
            ticketId,
            storeName,
            auditPeriod,
            totalClaimAmount: journalEntry?.totalDebit,
            cases: committedCases.map((c) => ({
              orderId: String(c.orderId ?? ''),
              type: String(c.type ?? ''),
              claimAmount: Number(c.claimAmount ?? 0),
              physicalVerificationNote: c.physicalVerificationNote
                ? String(c.physicalVerificationNote)
                : undefined,
            })),
          })
        : null;

    await rekonRepository.persistRunToPostgresIfConfigured(run, chatDraft ?? undefined).catch((err) => {
      console.warn('[DB_WRITE_THROUGH_WARN]', err instanceof Error ? err.message : err);
    });

    return {
      run,
      ticketId,
      storeName,
      auditPeriod,
      chatDraft,
      pdfDownloadUrl: ticketId ? `/api/v1/disputes/${ticketId}/pdf` : null,
      pdfBase64: pdfRecord?.pdfBase64 ?? null,
      pdfFileName: pdfRecord?.fileName ?? null,
      committedCases,
      journalEntry,
      webhookReceipt: stepOutput?.webhookReceipt ?? null,
    };
  },

  async listDisputes(params: { page: number; limit: number }) {
    try {
      const dbResult = await rekonRepository.listDisputesFromDb(params);
      if (dbResult) {
        return dbResult;
      }
    } catch (err) {
      console.warn('[DB_READ_DISPUTES_WARN]', err instanceof Error ? err.message : err);
    }

    const disputes = rekonRepository.listDisputes(params);
    const store = rekonRepository.getStore();
    return {
      ...disputes,
      journals: store.adjustmentJournals,
      pdfs: store.generatedPdfs.map((p) => {
        const ticketCases = store.disputeLedger.filter((d) => d.ticketId === p.ticketId);
        const totalClaimRp = ticketCases.reduce(
          (sum, c) => sum + Number(c.claimAmount ?? 0),
          0
        );
        return {
          ticketId: p.ticketId,
          fileName: p.fileName,
          byteLength: p.byteLength,
          totalClaimRp,
          caseCount: ticketCases.length,
          chatDraft: buildMarketplaceChatDraft({
            ticketId: p.ticketId,
            totalClaimAmount: totalClaimRp,
            cases: ticketCases.map((c) => ({
              orderId: String(c.orderId ?? ''),
              type: String(c.type ?? ''),
              claimAmount: Number(c.claimAmount ?? 0),
            })),
          }),
          createdAt: p.createdAt,
          downloadUrl: `/api/v1/disputes/${p.ticketId}/pdf`,
        };
      }),
    };
  },

  async getDisputePdfOrThrow(ticketId: string) {
    const pdfRecord = rekonRepository.getPdfByTicket(ticketId);
    if (pdfRecord) {
      return {
        fileName: pdfRecord.fileName,
        buffer: Buffer.from(pdfRecord.pdfBase64, 'base64'),
      };
    }

    try {
      const dbPdf = await rekonRepository.getPdfByTicketFromDb(ticketId);
      if (dbPdf) {
        return {
          fileName: dbPdf.fileName,
          buffer: Buffer.from(dbPdf.pdfBase64, 'base64'),
        };
      }
    } catch (err) {
      console.warn('[DB_READ_PDF_WARN]', err instanceof Error ? err.message : err);
    }

    throw new NotFoundError(`PDF untuk tiket "${ticketId}" tidak ditemukan.`);
  },

  getAnalytics() {
    const store = rekonRepository.getStore();
    const orchestrator = rekonRepository.getOrchestrator();
    const runs = Array.from(orchestrator.runs.values());

    let totalOrdersScanned = 0;
    let totalDetectedLossRp = 0;
    const categoryTotals: Record<string, { count: number; amountRp: number }> = {
      RETURN_PHYSICAL_CHECK: { count: 0, amountRp: 0 },
      SHIPPING_OVERCHARGE: { count: 0, amountRp: 0 },
      UNSETTLED_COMPLETED_ORDER: { count: 0, amountRp: 0 },
      UNEXPECTED_FEE_DEDUCTION: { count: 0, amountRp: 0 },
    };
    const courierTotals = new Map<string, { count: number; amountRp: number }>();

    for (const run of runs) {
      const recStep = run.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
      const output = recStep?.output as
        | { summary?: { totalOrdersScanned?: number; totalPotentialLossRp?: number }; anomalies?: RekonAnomaly[] }
        | undefined;

      totalOrdersScanned += Number(output?.summary?.totalOrdersScanned ?? 0);
      totalDetectedLossRp += Number(output?.summary?.totalPotentialLossRp ?? 0);

      for (const item of output?.anomalies ?? []) {
        if (!categoryTotals[item.type]) {
          categoryTotals[item.type] = { count: 0, amountRp: 0 };
        }
        categoryTotals[item.type].count += 1;
        categoryTotals[item.type].amountRp += item.claimAmount;

        const courierName = item.courier || 'Lainnya';
        const cur = courierTotals.get(courierName) ?? { count: 0, amountRp: 0 };
        cur.count += 1;
        cur.amountRp += item.claimAmount;
        courierTotals.set(courierName, cur);
      }
    }

    const totalCommittedRp = store.disputeLedger.reduce(
      (sum, item) => sum + Number(item.claimAmount ?? 0),
      0
    );

    return {
      overview: {
        totalRuns: runs.length,
        totalOrdersScanned,
        totalDetectedLossRp,
        totalCommittedRp,
        committedDisputesCount: store.disputeLedger.length,
        pendingApprovalsCount: runs.filter((r) => r.status === 'AWAITING_APPROVAL').length,
      },
      byCategory: Object.entries(categoryTotals).map(([type, stats]) => ({
        type,
        count: stats.count,
        amountRp: stats.amountRp,
      })),
      byCourier: Array.from(courierTotals.entries())
        .map(([courier, stats]) => ({
          courier,
          count: stats.count,
          amountRp: stats.amountRp,
        }))
        .sort((a, b) => b.amountRp - a.amountRp),
    };
  },

  listWebhookReceipts() {
    const inbox = rekonRepository.getWebhookInbox();
    return { count: inbox.length, inbox };
  },

  receiveMockWebhook(payload: Record<string, unknown>) {
    const inbox = rekonRepository.getWebhookInbox();
    const entry = {
      receiptId: `WH-${Date.now()}`,
      dispatchedAt: new Date().toISOString(),
      mode: 'http-post-mock',
      status: 200,
      payload,
    };
    inbox.unshift(entry);
    return { receipt: entry };
  },
};
