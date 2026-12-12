import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const PORT = 3098;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`${BASE}/api/v1/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server did not become ready on port ${PORT}`);
}

async function main() {
  const proc = spawn('npx.cmd', ['next', 'start', '-p', String(PORT)], {
    cwd: 'E:/ProjectWebsitev2/Ipb/prikitiw/apps/web',
    stdio: 'ignore',
    shell: true,
  });

  try {
    await waitForServer();

    // 1. Health + Security Headers
    const healthRes = await fetch(`${BASE}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
    const healthJson = await healthRes.json();
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.data.version, '1.0.0');

    // 2. Presets (4 presets)
    const presetsRes = await fetch(`${BASE}/api/v1/presets`);
    assert.equal(presetsRes.status, 200);
    const presetsJson = await presetsRes.json();
    assert.equal(presetsJson.data.presets.length, 4);

    // 3. Validation Error (422)
    const invalidRes = await fetch(`${BASE}/api/v1/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(invalidRes.status, 422);
    const invalidJson = await invalidRes.json();
    assert.equal(invalidJson.error.code, 'VALIDATION_ERROR');

    // 4. Not Found (404)
    const notFoundRes = await fetch(`${BASE}/api/v1/runs/non-existent-id`);
    assert.equal(notFoundRes.status, 404);
    const notFoundJson = await notFoundRes.json();
    assert.equal(notFoundJson.error.code, 'NOT_FOUND');

    // 5. Start Run sample-w49 (201, AWAITING_APPROVAL, 20 anomalies)
    const startRes = await fetch(`${BASE}/api/v1/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presetId: 'sample-w49', actor: 'API Test' }),
    });
    assert.equal(startRes.status, 201);
    const startJson = await startRes.json();
    const run = startJson.data.run;
    assert.equal(run.status, 'AWAITING_APPROVAL');
    const recStep = run.steps.find((s) => s.toolName === 'reconcile_orders_and_settlement');
    assert.equal(recStep.output.summary.totalAnomalies, 20);

    // 6. Approve excluding 1 return + editing 1 amount (200, COMPLETED, 19 committed)
    const approvalId = run.pendingApproval.approvalId;
    const pkgStep = run.steps.find((s) => s.toolName === 'generate_dispute_package');
    const cases = Array.isArray(run.pendingApproval.proposedArgs.cases)
      ? run.pendingApproval.proposedArgs.cases
      : pkgStep.output.cases;
    const firstReturn = cases.find((c) => c.type === 'RETURN_PHYSICAL_CHECK');
    const firstShipping = cases.find((c) => c.type === 'SHIPPING_OVERCHARGE');

    const decRes = await fetch(`${BASE}/api/v1/approvals/${approvalId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runId: run.runId,
        decision: 'APPROVE',
        actor: 'API Test',
        excludedOrderIds: [firstReturn.orderId],
        editedAmounts: { [firstShipping.orderId]: firstShipping.claimAmount - 1000 },
        approvalNote: 'Verified by API integration test',
      }),
    });
    assert.equal(decRes.status, 200);
    const decJson = await decRes.json();
    assert.equal(decJson.data.run.status, 'COMPLETED');
    assert.ok(decJson.data.ticketId.startsWith('RG-DSP-'));
    assert.equal(
      decJson.data.journalEntry.totalDebit,
      decJson.data.journalEntry.totalCredit
    );

    // 7. Replay decision on same approvalId -> 409 CONFLICT
    const replayRes = await fetch(`${BASE}/api/v1/approvals/${approvalId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ runId: run.runId, decision: 'APPROVE', actor: 'Replay' }),
    });
    assert.equal(replayRes.status, 409);
    const replayJson = await replayRes.json();
    assert.equal(replayJson.error.code, 'CONFLICT');

    // 8. Download PDF -> 200, application/pdf, %PDF-1.4
    const pdfRes = await fetch(`${BASE}${decJson.data.pdfDownloadUrl}`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuf.subarray(0, 8).toString('ascii'), '%PDF-1.4');

    // 9. Analytics & Paginated Disputes -> 200
    const [analyticsRes, disputesRes] = await Promise.all([
      fetch(`${BASE}/api/v1/analytics`),
      fetch(`${BASE}/api/v1/disputes?page=1&limit=10`),
    ]);
    assert.equal(analyticsRes.status, 200);
    assert.equal(disputesRes.status, 200);
    const disputesJson = await disputesRes.json();
    assert.equal(disputesJson.data.pagination.total, 19);

    // 10. Clean preset -> COMPLETED immediately (0 anomalies, HITL skipped)
    const cleanRes = await fetch(`${BASE}/api/v1/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presetId: 'clean-10' }),
    });
    assert.equal(cleanRes.status, 201);
    const cleanJson = await cleanRes.json();
    assert.equal(cleanJson.data.run.status, 'COMPLETED');

    // 11. Cross-Lambda Serverless Rehydration via runSnapshot (simulates fresh Lambda container)
    const crossRunId = 'serverless-rehydrated-run-001';
    const crossApprovalId = 'serverless-rehydrated-approval-001';
    const clonedSnap = structuredClone(run);
    clonedSnap.runId = crossRunId;
    clonedSnap.pendingApproval.runId = crossRunId;
    clonedSnap.pendingApproval.approvalId = crossApprovalId;

    const rehydrateRes = await fetch(`${BASE}/api/v1/approvals/${crossApprovalId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runId: crossRunId,
        decision: 'APPROVE',
        actor: 'Serverless Test',
        runSnapshot: clonedSnap,
      }),
    });
    assert.equal(rehydrateRes.status, 200);
    const rehydrateJson = await rehydrateRes.json();
    assert.equal(rehydrateJson.data.run.status, 'COMPLETED');
    assert.ok(typeof rehydrateJson.data.pdfBase64 === 'string' && rehydrateJson.data.pdfBase64.length > 100);
    const rehydratedPdf = Buffer.from(rehydrateJson.data.pdfBase64, 'base64').toString('latin1');
    assert.ok(rehydratedPdf.startsWith('%PDF-1.4'));

    console.log('ALL 11 API INTEGRATION CHECKS PASSED');
  } finally {
    spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
