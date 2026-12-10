import { randomUUID } from 'node:crypto';
import { ApprovalStatus } from './types.js';

/**
 * Human-in-the-Loop checkpoint gate (Pillar 4).
 * Prevents high-risk external side effects until an authorized human approves,
 * edits parameters, or rejects the proposed action.
 */
export class ApprovalGate {
  /**
   * @param {object} [options]
   * @param {Map<string, object>} [options.store] Optional external Map-compatible store for DB adapters
   */
  constructor(options = {}) {
    this.tickets = options.store ?? new Map();
  }

  /**
   * Create a pending approval checkpoint for a high-risk step.
   */
  createCheckpoint({ runId, stepId, toolName, proposedArgs, reasoning, impactSummary }) {
    if (!runId || !stepId || !toolName) {
      throw new Error('createCheckpoint requires runId, stepId, and toolName.');
    }

    const approvalId = randomUUID();
    const ticket = {
      approvalId,
      runId,
      stepId,
      toolName,
      proposedArgs: structuredClone(proposedArgs ?? {}),
      finalArgs: null,
      reasoning: reasoning ?? '',
      impactSummary: impactSummary ?? `Eksekusi aksi berisiko tinggi: ${toolName}`,
      status: ApprovalStatus.PENDING,
      actor: null,
      note: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };

    this.tickets.set(approvalId, ticket);
    return structuredClone(ticket);
  }

  /**
   * Record a human decision (APPROVE or REJECT) on a pending checkpoint.
   * Rejects replay / double-decision attempts.
   */
  decide(approvalId, { decision, actor = 'human-reviewer', editedArgs = null, note = '' } = {}) {
    const ticket = this.tickets.get(approvalId);
    if (!ticket) {
      throw new Error(`Approval checkpoint "${approvalId}" not found.`);
    }
    if (ticket.status !== ApprovalStatus.PENDING) {
      throw new Error(
        `Approval checkpoint "${approvalId}" is already ${ticket.status} and cannot be decided again.`
      );
    }
    if (decision !== 'APPROVE' && decision !== 'REJECT') {
      throw new Error(`Invalid decision "${decision}". Expected "APPROVE" or "REJECT".`);
    }

    const decidedAt = new Date().toISOString();
    if (decision === 'APPROVE') {
      ticket.status = ApprovalStatus.APPROVED;
      ticket.finalArgs =
        editedArgs && typeof editedArgs === 'object'
          ? { ...ticket.proposedArgs, ...structuredClone(editedArgs) }
          : structuredClone(ticket.proposedArgs);
    } else {
      ticket.status = ApprovalStatus.REJECTED;
      ticket.finalArgs = null;
    }

    ticket.actor = actor;
    ticket.note = note;
    ticket.decidedAt = decidedAt;
    this.tickets.set(approvalId, ticket);

    return structuredClone(ticket);
  }

  /**
   * Get a single checkpoint ticket by ID.
   */
  get(approvalId) {
    const ticket = this.tickets.get(approvalId);
    return ticket ? structuredClone(ticket) : null;
  }

  /**
   * List pending checkpoints, optionally filtered by runId.
   */
  listPending(runId = null) {
    const results = [];
    for (const ticket of this.tickets.values()) {
      if (ticket.status !== ApprovalStatus.PENDING) continue;
      if (runId && ticket.runId !== runId) continue;
      results.push(structuredClone(ticket));
    }
    return results;
  }
}
