/**
 * Risk levels governing whether a tool call requires human authorization.
 * HIGH risk tools are always paused at the ApprovalGate before execution.
 */
export const RiskLevel = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
});

/**
 * Lifecycle states of an agent orchestration run.
 */
export const RunStatus = Object.freeze({
  PLANNING: 'PLANNING',
  EXECUTING: 'EXECUTING',
  AWAITING_APPROVAL: 'AWAITING_APPROVAL',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  FAILED: 'FAILED',
});

/**
 * Lifecycle states of an individual decomposed sub-task.
 */
export const StepStatus = Object.freeze({
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  AWAITING_APPROVAL: 'AWAITING_APPROVAL',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
});

/**
 * Decision states for a Human-in-the-Loop checkpoint ticket.
 */
export const ApprovalStatus = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
});
