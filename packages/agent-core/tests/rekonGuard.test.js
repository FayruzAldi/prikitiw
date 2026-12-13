import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AnomalyType,
  RunStatus,
  createRekonGuardOrchestrator,
  createRekonGuardStore,
  mapColumns,
} from '../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data', 'sample-week-w49');
const orderCsv = readFileSync(join(DATA_DIR, 'order_report_shopee_w49.csv'), 'utf8');
const settlementCsv = readFileSync(join(DATA_DIR, 'settlement_report_shopee_w49.csv'), 'utf8');

test('1. RekonGuard scans 180 orders, detects 20 exact anomalies, and pauses at HITL Gate', async () => {
  const store = createRekonGuardStore();
  let webhookCalls = 0;

  const { orchestrator } = createRekonGuardOrchestrator({
    store,
    webhookSender: async (payload) => {
      webhookCalls += 1;
      return { mode: 'test-mock', status: 200, receiptId: `RCP-${payload.ticketId}` };
    },
  });

  const paused = await orchestrator.startRun({
    goal: 'Audit rekonsiliasi minggu W49 Langkah Lokal Bandung',
    context: {
      storeName: 'Langkah Lokal Bandung',
      auditPeriod: '1-7 Des 2026',
      orderCsv,
      settlementCsv,
      reconcileConfig: { auditReferenceDate: '2026-12-10' },
    },
    actor: 'Aldiansyah',
  });

  assert.equal(paused.status, RunStatus.AWAITING_APPROVAL);

  const reconcileResult = paused.stepOutputs['step-2'];
  assert.equal(reconcileResult.summary.totalOrdersScanned, 180);
  assert.equal(reconcileResult.summary.totalSettlementsMatched, 178);
  assert.equal(reconcileResult.summary.totalAnomalies, 20);
  assert.equal(reconcileResult.summary.countsByType[AnomalyType.RETURN_PHYSICAL_CHECK], 4);
  assert.equal(reconcileResult.summary.countsByType[AnomalyType.SHIPPING_OVERCHARGE], 11);
  assert.equal(reconcileResult.summary.countsByType[AnomalyType.UNSETTLED_COMPLETED_ORDER], 2);
  assert.equal(reconcileResult.summary.countsByType[AnomalyType.UNEXPECTED_FEE_DEDUCTION], 3);
  assert.ok(reconcileResult.flaggedCouriers.some((c) => c.courier === 'J&T Express' && c.anomalyCount >= 11));

  // Before human authorization, zero permanent side effects may occur
  assert.equal(store.disputeLedger.length, 0);
  assert.equal(store.adjustmentJournals.length, 0);
  assert.equal(store.generatedPdfs.length, 0);
  assert.equal(webhookCalls, 0);
});

test('2. Physical-Truth HITL Approval: excludes 1 found return, edits claim amount, commits balanced journal & valid PDF', async () => {
  const store = createRekonGuardStore();
  let webhookCalls = 0;

  const { orchestrator } = createRekonGuardOrchestrator({
    store,
    webhookSender: async (payload) => {
      webhookCalls += 1;
      return { mode: 'test-mock', status: 200, receiptId: `RCP-${payload.ticketId}` };
    },
  });

  const paused = await orchestrator.startRun({
    goal: 'Audit minggu W49',
    context: {
      storeName: 'Langkah Lokal Bandung',
      auditPeriod: '1-7 Des 2026',
      orderCsv,
      settlementCsv,
    },
  });

  const proposedCases = paused.pendingApproval.proposedArgs.cases;
  const returnCases = proposedCases.filter((c) => c.type === AnomalyType.RETURN_PHYSICAL_CHECK);
  const shippingCase = proposedCases.find((c) => c.type === AnomalyType.SHIPPING_OVERCHARGE);

  const excludedReturnId = returnCases[0].orderId;
  const keptReturnId = returnCases[1].orderId;
  const editedShippingAmount = shippingCase.claimAmount - 2000;

  const expectedTotal =
    proposedCases
      .filter((c) => c.orderId !== excludedReturnId)
      .reduce((sum, c) => sum + c.claimAmount, 0) - 2000;

  const completed = await orchestrator.resumeAfterDecision({
    runId: paused.runId,
    approvalId: paused.pendingApproval.approvalId,
    decision: 'APPROVE',
    actor: 'Raka (Owner)',
    editedArgs: {
      excludedOrderIds: [excludedReturnId],
      editedAmounts: { [shippingCase.orderId]: editedShippingAmount },
      physicalVerificationNotes: {
        [keptReturnId]: 'Rak B2 sudah dicek fisik, paket tidak ada',
      },
      approver: 'Raka (Owner)',
      approvalNote: '1 retur ternyata baru tiba di gudang pagi ini, 19 kasus lainnya valid diajukan.',
    },
    note: 'Verifikasi fisik gudang selesai',
  });

  assert.equal(completed.status, RunStatus.COMPLETED);
  assert.equal(store.disputeLedger.length, 19);
  assert.equal(store.adjustmentJournals.length, 1);
  assert.equal(store.adjustmentJournals[0].totalDebit, expectedTotal);
  assert.equal(store.adjustmentJournals[0].totalCredit, expectedTotal);
  assert.equal(webhookCalls, 1);
  assert.equal(store.webhookReceipts.length, 1);

  assert.equal(store.generatedPdfs.length, 1);
  const pdfText = Buffer.from(store.generatedPdfs[0].pdfBase64, 'base64').toString('latin1');
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.ok(pdfText.includes('%%EOF'));
  assert.ok(pdfText.includes('Raka \\(Owner\\)'));
  assert.ok(pdfText.includes(paused.pendingApproval.proposedArgs.ticketId));
  assert.ok(pdfText.includes('Selisih Ongkir Kurir'));
  assert.ok(pdfText.includes('Retur Hilang \\(Cek Fisik\\)'));
  assert.ok(!pdfText.includes('RETURN_PHYSICAL_CHECK'));
  assert.ok(!pdfText.includes('SHIPPING_OVERCHARGE'));
  assert.ok(!pdfText.includes('UNSETTLED_COMPLETED_ORDER'));
  assert.ok(!pdfText.includes('UNEXPECTED_FEE_DEDUCTION'));
  assert.ok(!pdfText.includes('DRAF SURAT BANDING RESMI'));
});

test('3. Human REJECT blocks all ledger writes, PDF generation, and webhook dispatch', async () => {
  const store = createRekonGuardStore();
  let webhookCalls = 0;

  const { orchestrator } = createRekonGuardOrchestrator({
    store,
    webhookSender: async () => {
      webhookCalls += 1;
      return { status: 200 };
    },
  });

  const paused = await orchestrator.startRun({
    goal: 'Audit minggu W49',
    context: { orderCsv, settlementCsv },
  });

  const rejected = await orchestrator.resumeAfterDecision({
    runId: paused.runId,
    approvalId: paused.pendingApproval.approvalId,
    decision: 'REJECT',
    actor: 'Raka (Owner)',
    note: 'Tunggu rekonsiliasi stok opname akhir minggu',
  });

  assert.equal(rejected.status, RunStatus.REJECTED);
  assert.equal(store.disputeLedger.length, 0);
  assert.equal(store.adjustmentJournals.length, 0);
  assert.equal(store.generatedPdfs.length, 0);
  assert.equal(webhookCalls, 0);
});

test('4. Adaptive Schema Mapping handles alternative column names and flags unknown headers', async () => {
  const headers = ['Order ID', 'Order Status', 'Product Price', 'Expected Shipping', 'Kolom Asing Baru'];
  const mapped = await mapColumns(headers, 'order');

  assert.equal(mapped.missingRequired.length, 0);
  assert.equal(mapped.columnMap.orderId, 'Order ID');
  assert.equal(mapped.columnMap.productPrice, 'Product Price');
  assert.deepEqual(mapped.unmappedHeaders, ['Kolom Asing Baru']);
  assert.ok(mapped.confidence < 1 && mapped.confidence >= 0.75);
});

test('5. Clean dataset (0 anomalies) completes directly and skips HITL gate without side effects', async () => {
  const cleanDir = join(__dirname, '..', '..', '..', 'test-csv', '03-clean-no-anomalies');
  const cleanOrderCsv = readFileSync(join(cleanDir, 'order_report_clean.csv'), 'utf8');
  const cleanSettlementCsv = readFileSync(join(cleanDir, 'settlement_report_clean.csv'), 'utf8');

  const store = createRekonGuardStore();
  let webhookCalls = 0;

  const { orchestrator } = createRekonGuardOrchestrator({
    store,
    webhookSender: async () => {
      webhookCalls += 1;
      return { status: 200 };
    },
  });

  const completed = await orchestrator.startRun({
    goal: 'Audit dataset bersih',
    context: {
      storeName: 'Kopi Bersih Nusantara',
      auditPeriod: '2-6 Des 2026',
      orderCsv: cleanOrderCsv,
      settlementCsv: cleanSettlementCsv,
    },
  });

  assert.equal(completed.status, RunStatus.COMPLETED);
  assert.equal(completed.pendingApproval, null);
  const commitStep = completed.steps.find((s) => s.toolName === 'commit_dispute_and_journal');
  assert.equal(commitStep.output.skipped, true);
  assert.ok(completed.auditLog.some((e) => e.eventType === 'STEP_SKIPPED'));
  assert.equal(store.disputeLedger.length, 0);
  assert.equal(store.adjustmentJournals.length, 0);
  assert.equal(store.generatedPdfs.length, 0);
  assert.equal(webhookCalls, 0);
});

test('6. mapColumns invokes optionalLlmMapper when unfamiliar column headers appear', async () => {
  const headers = ['Kode_TRX_Unik', 'Status_Kirim', 'Nominal_Barang', 'Estimasi_Kirim'];
  let llmCalled = false;

  const mapped = await mapColumns(headers, 'order', async ({ missingRequired }) => {
    llmCalled = true;
    assert.ok(missingRequired.includes('orderId'));
    return {
      orderId: 'Kode_TRX_Unik',
      orderStatus: 'Status_Kirim',
      productPrice: 'Nominal_Barang',
      expectedShipping: 'Estimasi_Kirim',
    };
  });

  assert.equal(llmCalled, true);
  assert.equal(mapped.mappingMode, 'hybrid-llm-assisted');
  assert.equal(mapped.missingRequired.length, 0);
  assert.equal(mapped.columnMap.orderId, 'Kode_TRX_Unik');
});
