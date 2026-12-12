declare module '@prikitiw/agent-core' {
  export const RiskLevel: {
    readonly LOW: 'LOW';
    readonly MEDIUM: 'MEDIUM';
    readonly HIGH: 'HIGH';
  };

  export const RunStatus: {
    readonly PLANNING: 'PLANNING';
    readonly EXECUTING: 'EXECUTING';
    readonly AWAITING_APPROVAL: 'AWAITING_APPROVAL';
    readonly COMPLETED: 'COMPLETED';
    readonly REJECTED: 'REJECTED';
    readonly FAILED: 'FAILED';
  };

  export const StepStatus: {
    readonly PENDING: 'PENDING';
    readonly RUNNING: 'RUNNING';
    readonly AWAITING_APPROVAL: 'AWAITING_APPROVAL';
    readonly APPROVED: 'APPROVED';
    readonly REJECTED: 'REJECTED';
    readonly COMPLETED: 'COMPLETED';
    readonly FAILED: 'FAILED';
  };

  export const ApprovalStatus: {
    readonly PENDING: 'PENDING';
    readonly APPROVED: 'APPROVED';
    readonly REJECTED: 'REJECTED';
  };

  export const AnomalyType: {
    readonly SHIPPING_OVERCHARGE: 'SHIPPING_OVERCHARGE';
    readonly UNEXPECTED_FEE_DEDUCTION: 'UNEXPECTED_FEE_DEDUCTION';
    readonly UNSETTLED_COMPLETED_ORDER: 'UNSETTLED_COMPLETED_ORDER';
    readonly RETURN_PHYSICAL_CHECK: 'RETURN_PHYSICAL_CHECK';
  };

  export const ANOMALY_TYPE_LABELS: Readonly<Record<string, string>>;
  export function getAnomalyLabel(type: string): string;

  export interface RekonAnomaly {
    orderId: string;
    trackingNumber: string;
    sku: string;
    productName: string;
    courier: string;
    type: string;
    claimAmount: number;
    requiresPhysicalCheck: boolean;
    evidence: string;
    slaDeadline: string;
    slaDaysRemaining: number;
    urgency: string;
  }

  export interface RekonStore {
    disputeLedger: Array<Record<string, unknown>>;
    adjustmentJournals: Array<{
      journalId: string;
      ticketId: string;
      postedAt: string;
      postedBy: string;
      lines: Array<{ account: string; debit: number; credit: number }>;
      totalDebit: number;
      totalCredit: number;
    }>;
    generatedPdfs: Array<{
      ticketId: string;
      fileName: string;
      byteLength: number;
      pdfBase64: string;
      createdAt: string;
    }>;
    webhookReceipts: Array<Record<string, unknown>>;
  }

  export interface AgentRun {
    runId: string;
    goal: string;
    actor: string;
    context: Record<string, unknown>;
    status: string;
    goalSummary: string | null;
    reasoning: string | null;
    plannerMode: string | null;
    steps: Array<{
      id: string;
      title: string;
      toolName: string;
      args: Record<string, unknown> | null;
      rationale: string;
      impactSummary: string | null;
      status: string;
      output: Record<string, unknown> | null;
      approvalId: string | null;
      error: string | null;
    }>;
    stepOutputs: Record<string, Record<string, unknown>>;
    pendingApproval: {
      approvalId: string;
      runId: string;
      stepId: string;
      toolName: string;
      proposedArgs: Record<string, unknown>;
      finalArgs: Record<string, unknown> | null;
      reasoning: string;
      impactSummary: string;
      status: string;
      actor: string | null;
      note: string | null;
      createdAt: string;
      decidedAt: string | null;
    } | null;
    error: string | null;
    auditLog: Array<{
      seq: number;
      timestamp: string;
      eventType: string;
      details: Record<string, unknown>;
    }>;
    createdAt: string;
    updatedAt: string;
  }

  export interface AgentOrchestrator {
    runs: Map<string, AgentRun>;
    startRun(input: {
      goal: string;
      context?: Record<string, unknown>;
      actor?: string;
    }): Promise<AgentRun>;
    resumeAfterDecision(input: {
      runId: string;
      approvalId: string;
      decision: 'APPROVE' | 'REJECT';
      actor?: string;
      editedArgs?: Record<string, unknown> | null;
      note?: string;
      continueOnReject?: boolean;
    }): Promise<AgentRun>;
    getRun(runId: string): AgentRun | null;
  }

  export interface ApprovalGate {
    tickets: Map<string, Record<string, unknown>>;
  }

  export function createRekonGuardStore(): RekonStore;
  export function createRekonGuardOrchestrator(options?: {
    store?: RekonStore;
    webhookSender?: (payload: Record<string, unknown>) => Promise<Record<string, unknown>>;
    webhookUrl?: string;
    geminiApiKey?: string;
    allowFallback?: boolean;
  }): {
    orchestrator: AgentOrchestrator;
    toolRegistry: unknown;
    approvalGate: ApprovalGate;
    store: RekonStore;
  };
  export function formatIdr(amount: number): string;
}
