import { randomUUID } from 'node:crypto';
import { AgentOrchestrator } from '../../orchestrator.js';
import { ApprovalGate } from '../../approvalGate.js';
import { GeminiPlannerAdapter, RuleBasedFallbackPlanner } from '../../planner.js';
import { ToolRegistry } from '../../toolRegistry.js';
import { RiskLevel } from '../../types.js';
import { mapColumns, normalizeRecords, parseCsv } from './csvParser.js';
import { generateDisputePdf } from './pdfGenerator.js';
import { AnomalyType, reconcileMarketplaceData } from './reconciliationEngine.js';

/**
 * In-memory structured store for RekonGuard (easily swappable with PostgreSQL/SQLite in apps/api).
 */
export function createRekonGuardStore() {
  return {
    disputeLedger: [],
    adjustmentJournals: [],
    generatedPdfs: [],
    webhookReceipts: [],
  };
}

/**
 * Deterministic 5-step planner for RekonGuard.
 * Chains outputs across steps using previousOutputs so execution is 100% reproducible.
 */
export function createRekonGuardFallbackPlanner() {
  return new RuleBasedFallbackPlanner(({ context }) => ({
    goalSummary: `Audit rekonsiliasi dana & deteksi sengketa (${context.storeName || 'Toko Omnichannel'})`,
    reasoning:
      'Memetakan 2 CSV ekspor platform, mencocokkan selisih ongkir/admin/pencairan/retur secara deterministik, mengurutkan urgensi SLA, menyusun paket PDF banding, dan meminta verifikasi fisik manusia di Approval Gate sebelum komit ledger & dispatch tiket.',
    steps: [
      {
        id: 'step-1',
        title: 'Parse & Adaptive Schema Mapping (2 CSV)',
        toolName: 'parse_and_map_csv',
        args: {
          orderCsv: context.orderCsv,
          settlementCsv: context.settlementCsv,
        },
        rationale: 'Menormalisasi header Shopee/TikTok ke skema kanonik tanpa ketergantungan log gudang.',
      },
      {
        id: 'step-2',
        title: 'Rekonsiliasi Lintas-Dokumen Deterministik',
        toolName: 'reconcile_orders_and_settlement',
        args: ({ previousOutputs }) => ({
          orders: previousOutputs['step-1'].orders,
          settlements: previousOutputs['step-1'].settlements,
          config: context.reconcileConfig ?? {},
        }),
        rationale: 'Menghitung 4 tipe anomali dan sisa hari SLA klaim secara matematis.',
      },
      {
        id: 'step-3',
        title: 'Prioritasi SLA & Pemisahan Verifikasi Fisik',
        toolName: 'prioritize_sla_disputes',
        args: ({ previousOutputs }) => ({
          anomalies: previousOutputs['step-2'].anomalies,
          minClaimAmount: context.reconcileConfig?.minClaimAmount ?? 15000,
        }),
        rationale: 'Memisahkan temuan finansial murni dan retur yang wajib dicek fisiknya oleh manusia.',
      },
      {
        id: 'step-4',
        title: 'Susun Draf Paket Banding PDF & Jurnal Penyesuaian',
        toolName: 'generate_dispute_package',
        args: ({ previousOutputs }) => ({
          storeName: context.storeName || 'Langkah Lokal Bandung',
          auditPeriod: context.auditPeriod || '1-7 Des 2026',
          prioritizedCases: previousOutputs['step-3'].prioritizedCases,
        }),
        rationale: 'Menyiapkan draf dokumen banding dan draf jurnal piutang sebelum otorisasi manusia.',
      },
      {
        id: 'step-5',
        title: 'Komit Ledger, Terbitkan PDF Final & Dispatch Tiket (HITL Gate)',
        toolName: 'commit_dispute_and_journal',
        args: ({ previousOutputs }) => ({
          ticketId: previousOutputs['step-4'].ticketId,
          storeName: context.storeName || 'Langkah Lokal Bandung',
          auditPeriod: context.auditPeriod || '1-7 Des 2026',
          cases: previousOutputs['step-4'].cases,
          excludedOrderIds: [],
          editedAmounts: {},
          physicalVerificationNotes: {},
          approver: context.actor || 'Admin Keuangan',
        }),
        rationale: 'Membutuhkan konfirmasi kebenaran fisik retur dan otorisasi nominal akhir dari manusia.',
        impactSummary:
          'Akan mencatat piutang sengketa ke ledger akuntansi, menerbitkan PDF banding resmi, dan mengirim tiket dispatch eksternal.',
      },
    ],
  }));
}

/**
 * Assemble a ready-to-run RekonGuard AgentOrchestrator with all 5 Domain Tools.
 */
export function createRekonGuardOrchestrator(options = {}) {
  const store = options.store ?? createRekonGuardStore();
  const toolRegistry = new ToolRegistry();
  const approvalGate = options.approvalGate ?? new ApprovalGate();

  // Tool 1: parse_and_map_csv (LOW)
  toolRegistry.register({
    name: 'parse_and_map_csv',
    description: 'Parse Order Report & Settlement Report CSV with adaptive schema mapping.',
    riskLevel: RiskLevel.LOW,
    requiredArgs: ['orderCsv', 'settlementCsv'],
    async execute({ orderCsv, settlementCsv }) {
      const parsedOrders = parseCsv(orderCsv);
      const parsedSettlements = parseCsv(settlementCsv);

      const orderSchema = await mapColumns(parsedOrders.headers, 'order', options.optionalLlmMapper);
      const settlementSchema = await mapColumns(
        parsedSettlements.headers,
        'settlement',
        options.optionalLlmMapper
      );

      if (orderSchema.missingRequired.length > 0) {
        throw new Error(`Order CSV missing required columns: ${orderSchema.missingRequired.join(', ')}`);
      }
      if (settlementSchema.missingRequired.length > 0) {
        throw new Error(
          `Settlement CSV missing required columns: ${settlementSchema.missingRequired.join(', ')}`
        );
      }

      const orders = normalizeRecords(parsedOrders.records, orderSchema.columnMap, 'order');
      const settlements = normalizeRecords(
        parsedSettlements.records,
        settlementSchema.columnMap,
        'settlement'
      );

      return {
        orders,
        settlements,
        schemaReport: {
          order: {
            rowCount: orders.length,
            confidence: orderSchema.confidence,
            mappingMode: orderSchema.mappingMode,
            unmappedHeaders: orderSchema.unmappedHeaders,
          },
          settlement: {
            rowCount: settlements.length,
            confidence: settlementSchema.confidence,
            mappingMode: settlementSchema.mappingMode,
            unmappedHeaders: settlementSchema.unmappedHeaders,
          },
        },
      };
    },
  });

  // Tool 2: reconcile_orders_and_settlement (LOW)
  toolRegistry.register({
    name: 'reconcile_orders_and_settlement',
    description: 'Run deterministic financial reconciliation across orders and settlements.',
    riskLevel: RiskLevel.LOW,
    requiredArgs: ['orders', 'settlements'],
    async execute({ orders, settlements, config }) {
      return reconcileMarketplaceData({ orders, settlements, config });
    },
  });

  // Tool 3: prioritize_sla_disputes (LOW)
  toolRegistry.register({
    name: 'prioritize_sla_disputes',
    description: 'Filter claimable anomalies, sort by SLA urgency, and separate physical-check items.',
    riskLevel: RiskLevel.LOW,
    requiredArgs: ['anomalies'],
    async execute({ anomalies, minClaimAmount = 15000 }) {
      const eligible = anomalies.filter((a) => a.claimAmount >= minClaimAmount);
      const prioritizedCases = [...eligible].sort((a, b) => {
        if (a.slaDaysRemaining !== b.slaDaysRemaining) {
          return a.slaDaysRemaining - b.slaDaysRemaining;
        }
        return b.claimAmount - a.claimAmount;
      });

      const physicalCheckItems = prioritizedCases.filter(
        (c) => c.type === AnomalyType.RETURN_PHYSICAL_CHECK
      );
      const financialAnomalies = prioritizedCases.filter(
        (c) => c.type !== AnomalyType.RETURN_PHYSICAL_CHECK
      );

      return {
        prioritizedCases,
        physicalCheckItems,
        financialAnomalies,
        eligibleCount: prioritizedCases.length,
        totalEligibleClaimRp: prioritizedCases.reduce((sum, item) => sum + item.claimAmount, 0),
      };
    },
  });

  // Tool 4: generate_dispute_package (MEDIUM)
  toolRegistry.register({
    name: 'generate_dispute_package',
    description: 'Generate draft dispute ticket, balanced accounting journal draft, and draft PDF.',
    riskLevel: RiskLevel.MEDIUM,
    requiredArgs: ['storeName', 'auditPeriod', 'prioritizedCases'],
    async execute({ storeName, auditPeriod, prioritizedCases }) {
      const ticketId = `RG-DSP-${randomUUID().slice(0, 8).toUpperCase()}`;
      const totalProposedClaimRp = prioritizedCases.reduce((sum, item) => sum + item.claimAmount, 0);

      const draftPdfBuffer = generateDisputePdf({
        ticketId,
        storeName,
        auditPeriod,
        approver: 'DRAFT (MENUNGGU OTORISASI MANUSIA)',
        approvedAt: new Date().toISOString(),
        cases: prioritizedCases,
        totalClaimAmount: totalProposedClaimRp,
        note: 'Pratinjau sebelum persetujuan Human-in-the-Loop.',
      });

      return {
        ticketId,
        storeName,
        auditPeriod,
        cases: prioritizedCases,
        totalProposedClaimRp,
        draftJournal: {
          debitAccount: '1140 - Piutang Klaim Marketplace',
          creditAccount: '4200 - Pemulihan Potongan & Ongkir',
          amountRp: totalProposedClaimRp,
        },
        draftPdfBase64: draftPdfBuffer.toString('base64'),
      };
    },
  });

  // Tool 5: commit_dispute_and_journal (HIGH — Requires Human-in-the-Loop Approval Gate)
  toolRegistry.register({
    name: 'commit_dispute_and_journal',
    description:
      'Commit approved disputes to ledger, post balanced adjustment journal, render final PDF, and dispatch ticket.',
    riskLevel: RiskLevel.HIGH,
    requiredArgs: ['ticketId', 'storeName', 'auditPeriod', 'cases'],
    async execute({
      ticketId,
      storeName,
      auditPeriod,
      cases,
      excludedOrderIds = [],
      editedAmounts = {},
      physicalVerificationNotes = {},
      approver = 'Admin Keuangan',
      approvalNote = '',
    }) {
      const excludedSet = new Set(excludedOrderIds);
      const approvedCases = [];

      for (const item of cases) {
        if (excludedSet.has(item.orderId)) continue;
        const overriddenAmount =
          editedAmounts[item.orderId] !== undefined
            ? Number(editedAmounts[item.orderId])
            : item.claimAmount;

        approvedCases.push({
          ...item,
          claimAmount: overriddenAmount,
          physicalVerificationNote: physicalVerificationNotes[item.orderId] ?? '',
          approvedBy: approver,
        });
      }

      const finalTotalClaim = approvedCases.reduce((sum, item) => sum + item.claimAmount, 0);
      const approvedAt = new Date().toISOString();

      for (const approvedCase of approvedCases) {
        store.disputeLedger.push({
          ticketId,
          ...approvedCase,
          status: 'COMMITTED',
          committedAt: approvedAt,
        });
      }

      const journalEntry = {
        journalId: `JRN-${ticketId}`,
        ticketId,
        postedAt: approvedAt,
        postedBy: approver,
        lines: [
          { account: '1140 - Piutang Klaim Marketplace', debit: finalTotalClaim, credit: 0 },
          { account: '4200 - Pemulihan Potongan & Ongkir', debit: 0, credit: finalTotalClaim },
        ],
        totalDebit: finalTotalClaim,
        totalCredit: finalTotalClaim,
      };
      store.adjustmentJournals.push(journalEntry);

      const pdfBuffer = generateDisputePdf({
        ticketId,
        storeName,
        auditPeriod,
        approver,
        approvedAt,
        cases: approvedCases,
        totalClaimAmount: finalTotalClaim,
        note: approvalNote,
      });

      const pdfRecord = {
        ticketId,
        fileName: `${ticketId}_Paket_Banding.pdf`,
        byteLength: pdfBuffer.byteLength,
        pdfBase64: pdfBuffer.toString('base64'),
        createdAt: approvedAt,
      };
      store.generatedPdfs.push(pdfRecord);

      const dispatchPayload = {
        ticketId,
        storeName,
        auditPeriod,
        approvedCaseCount: approvedCases.length,
        excludedOrderIds,
        finalTotalClaim,
        approver,
        committedAt: approvedAt,
      };

      let receipt;
      if (typeof options.webhookSender === 'function') {
        receipt = await options.webhookSender(dispatchPayload);
      } else if (options.webhookUrl) {
        const res = await fetch(options.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dispatchPayload),
        });
        receipt = {
          mode: 'http-webhook',
          status: res.status,
          receiptId: `WH-${randomUUID().slice(0, 8)}`,
          dispatchedAt: approvedAt,
        };
      } else {
        receipt = {
          mode: 'local-dispatch-receipt',
          status: 200,
          receiptId: `RCP-${randomUUID().slice(0, 8).toUpperCase()}`,
          dispatchedAt: approvedAt,
        };
      }

      store.webhookReceipts.push(receipt);

      return {
        ticketId,
        approvedCaseCount: approvedCases.length,
        excludedCount: excludedOrderIds.length,
        finalTotalClaim,
        journalId: journalEntry.journalId,
        pdfFileName: pdfRecord.fileName,
        pdfByteLength: pdfRecord.byteLength,
        webhookReceipt: receipt,
      };
    },
  });

  const fallbackPlanner = createRekonGuardFallbackPlanner();
  const planner = new GeminiPlannerAdapter({
    apiKey: options.geminiApiKey ?? '',
    fallbackPlanner,
    allowFallback: options.allowFallback ?? true,
  });

  const orchestrator = new AgentOrchestrator({
    toolRegistry,
    approvalGate,
    planner,
  });

  return { orchestrator, toolRegistry, approvalGate, store };
}
