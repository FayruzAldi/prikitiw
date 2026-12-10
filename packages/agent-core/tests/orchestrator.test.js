import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AgentOrchestrator,
  ApprovalGate,
  RiskLevel,
  RuleBasedFallbackPlanner,
  RunStatus,
  StepStatus,
  ToolRegistry,
} from '../src/index.js';

function createTestHarness() {
  let externalDispatchCount = 0;
  let lastDispatchedPayload = null;

  const registry = new ToolRegistry();
  registry
    .register({
      name: 'read_records',
      description: 'Membaca data transaksi sintetis',
      riskLevel: RiskLevel.LOW,
      requiredArgs: ['batchId'],
      async execute({ batchId }) {
        return { batchId, discrepancyCount: 3, estimatedLoss: 450000 };
      },
    })
    .register({
      name: 'draft_action_package',
      description: 'Menyusun draf tindakan berbasis hasil analisis',
      riskLevel: RiskLevel.MEDIUM,
      requiredArgs: ['batchId', 'estimatedLoss'],
      async execute({ batchId, estimatedLoss }) {
        return { draftId: `DRAFT-${batchId}`, claimAmount: estimatedLoss };
      },
    })
    .register({
      name: 'commit_external_dispatch',
      description: 'Mengirim aksi eksternal permanen (wajib approval manusia)',
      riskLevel: RiskLevel.HIGH,
      requiredArgs: ['draftId', 'claimAmount'],
      async execute({ draftId, claimAmount }) {
        externalDispatchCount += 1;
        lastDispatchedPayload = { draftId, claimAmount };
        return { dispatched: true, referenceCode: `EXT-${draftId}`, claimAmount };
      },
    })
    .register({
      name: 'record_completion_summary',
      description: 'Mencatat ringkasan akhir setelah dispatch selesai',
      riskLevel: RiskLevel.LOW,
      requiredArgs: ['referenceCode'],
      async execute({ referenceCode }) {
        return { archived: true, referenceCode };
      },
    });

  const planner = new RuleBasedFallbackPlanner(({ context }) => ({
    goalSummary: 'Audit batch dan eksekusi tindak lanjut dengan gerbang persetujuan manusia',
    reasoning: 'Baca data dulu, susun draf, minta persetujuan sebelum kirim eksternal, lalu arsipkan.',
    steps: [
      {
        id: 'step-1',
        title: 'Baca data batch',
        toolName: 'read_records',
        args: { batchId: context.batchId },
        rationale: 'Mengumpulkan data mentah',
      },
      {
        id: 'step-2',
        title: 'Susun draf tindakan',
        toolName: 'draft_action_package',
        args: ({ previousOutputs }) => ({
          batchId: previousOutputs['step-1'].batchId,
          estimatedLoss: previousOutputs['step-1'].estimatedLoss,
        }),
        rationale: 'Menghitung nilai klaim/tindakan',
      },
      {
        id: 'step-3',
        title: 'Kirim aksi eksternal',
        toolName: 'commit_external_dispatch',
        args: ({ previousOutputs }) => ({
          draftId: previousOutputs['step-2'].draftId,
          claimAmount: previousOutputs['step-2'].claimAmount,
        }),
        rationale: 'Memicu aksi eksternal permanen',
        impactSummary: 'Akan mengirim pengajuan resmi ke sistem eksternal.',
      },
      {
        id: 'step-4',
        title: 'Arsipkan ringkasan',
        toolName: 'record_completion_summary',
        args: ({ previousOutputs }) => ({
          referenceCode: previousOutputs['step-3'].referenceCode,
        }),
        rationale: 'Menutup alur kerja dengan bukti arsip',
      },
    ],
  }));

  const approvalGate = new ApprovalGate();
  const orchestrator = new AgentOrchestrator({ toolRegistry: registry, approvalGate, planner });

  return {
    orchestrator,
    approvalGate,
    getExternalDispatchCount: () => externalDispatchCount,
    getLastDispatchedPayload: () => lastDispatchedPayload,
  };
}

test('1. Pipeline pauses automatically at HIGH-risk step without triggering side effect', async () => {
  const { orchestrator, getExternalDispatchCount } = createTestHarness();

  const run = await orchestrator.startRun({
    goal: 'Jalankan audit mingguan',
    context: { batchId: 'W49' },
    actor: 'Aldiansyah',
  });

  assert.equal(run.status, RunStatus.AWAITING_APPROVAL);
  assert.equal(run.steps[0].status, StepStatus.COMPLETED);
  assert.equal(run.steps[1].status, StepStatus.COMPLETED);
  assert.equal(run.steps[2].status, StepStatus.AWAITING_APPROVAL);
  assert.equal(run.steps[3].status, StepStatus.PENDING);
  assert.equal(getExternalDispatchCount(), 0);
  assert.ok(run.pendingApproval?.approvalId);
  assert.equal(run.pendingApproval.proposedArgs.claimAmount, 450000);
});

test('2. Human APPROVE with editedArgs executes tool with edited value and completes remaining steps', async () => {
  const { orchestrator, getExternalDispatchCount, getLastDispatchedPayload } = createTestHarness();

  const paused = await orchestrator.startRun({
    goal: 'Jalankan audit mingguan',
    context: { batchId: 'W49' },
  });

  const completed = await orchestrator.resumeAfterDecision({
    runId: paused.runId,
    approvalId: paused.pendingApproval.approvalId,
    decision: 'APPROVE',
    actor: 'Aldiansyah',
    editedArgs: { claimAmount: 425000 },
    note: 'Potong Rp25rb untuk selisih pembulatan',
  });

  assert.equal(completed.status, RunStatus.COMPLETED);
  assert.equal(getExternalDispatchCount(), 1);
  assert.deepEqual(getLastDispatchedPayload(), {
    draftId: 'DRAFT-W49',
    claimAmount: 425000,
  });
  assert.equal(completed.steps[2].status, StepStatus.COMPLETED);
  assert.equal(completed.steps[3].status, StepStatus.COMPLETED);
  assert.equal(completed.stepOutputs['step-4'].referenceCode, 'EXT-DRAFT-W49');

  const decisionLog = completed.auditLog.find((e) => e.eventType === 'APPROVAL_DECIDED');
  assert.equal(decisionLog.details.actor, 'Aldiansyah');
  assert.equal(decisionLog.details.editedArgs.claimAmount, 425000);
});

test('3. Human REJECT permanently blocks HIGH-risk side effect and logs rejection', async () => {
  const { orchestrator, getExternalDispatchCount } = createTestHarness();

  const paused = await orchestrator.startRun({
    goal: 'Jalankan audit mingguan',
    context: { batchId: 'W50' },
  });

  const rejected = await orchestrator.resumeAfterDecision({
    runId: paused.runId,
    approvalId: paused.pendingApproval.approvalId,
    decision: 'REJECT',
    actor: 'Khadijah',
    note: 'Data bukti fisik belum lengkap',
  });

  assert.equal(rejected.status, RunStatus.REJECTED);
  assert.equal(rejected.steps[2].status, StepStatus.REJECTED);
  assert.equal(rejected.steps[3].status, StepStatus.PENDING);
  assert.equal(getExternalDispatchCount(), 0);
  assert.ok(rejected.auditLog.some((e) => e.eventType === 'ACTION_BLOCKED_BY_HUMAN'));
});

test('4. Rejects replay / double-decision on an already decided approvalId', async () => {
  const { orchestrator, approvalGate } = createTestHarness();

  const paused = await orchestrator.startRun({
    goal: 'Uji anti-replay',
    context: { batchId: 'W51' },
  });
  const approvalId = paused.pendingApproval.approvalId;

  await orchestrator.resumeAfterDecision({
    runId: paused.runId,
    approvalId,
    decision: 'APPROVE',
    actor: 'Aldiansyah',
  });

  assert.throws(
    () => approvalGate.decide(approvalId, { decision: 'APPROVE', actor: 'attacker' }),
    /already APPROVED/
  );
  await assert.rejects(
    () =>
      orchestrator.resumeAfterDecision({
        runId: paused.runId,
        approvalId,
        decision: 'APPROVE',
        actor: 'attacker',
      }),
    /not awaiting approval/
  );
});

test('5. Missing required tool argument marks run FAILED with structured audit log', async () => {
  const { orchestrator } = createTestHarness();

  const failedRun = await orchestrator.startRun({
    goal: 'Uji validasi argumen hilang',
    context: {}, // batchId intentionally omitted
  });

  assert.equal(failedRun.status, RunStatus.FAILED);
  assert.match(failedRun.error, /missing required argument\(s\): batchId/i);
  assert.equal(failedRun.steps[0].status, StepStatus.FAILED);
  assert.ok(failedRun.auditLog.some((e) => e.eventType === 'RUN_FAILED'));
});
