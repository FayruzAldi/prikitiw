import { randomUUID } from 'node:crypto';
import { RiskLevel, RunStatus, StepStatus } from './types.js';

/**
 * Coordinates the 4 Mandatory AI Agent Pillars:
 * 1. Beyond Text Generation (computational & external side-effect tools)
 * 2. Reasoning & Task Decomposition (planner -> ordered sub-tasks)
 * 3. Tool Calling / Action Execution (ToolRegistry)
 * 4. Human-in-the-Loop Approval Gate (ApprovalGate + immutable auditLog)
 */
export class AgentOrchestrator {
  /**
   * @param {object} deps
   * @param {import('./toolRegistry.js').ToolRegistry} deps.toolRegistry
   * @param {import('./approvalGate.js').ApprovalGate} deps.approvalGate
   * @param {{ plan: Function }} deps.planner
   */
  constructor({ toolRegistry, approvalGate, planner }) {
    if (!toolRegistry || !approvalGate || !planner) {
      throw new Error('AgentOrchestrator requires toolRegistry, approvalGate, and planner.');
    }
    this.toolRegistry = toolRegistry;
    this.approvalGate = approvalGate;
    this.planner = planner;
    /** @type {Map<string, object>} */
    this.runs = new Map();
    /** @type {Map<string, Function>} */
    this.stepResolvers = new Map();
  }

  /**
   * Start a new agent run from a high-level user goal.
   * Executes LOW/MEDIUM steps automatically and pauses at the first HIGH-risk step.
   */
  async startRun({ goal, context = {}, actor = 'user' }) {
    if (!goal || typeof goal !== 'string') {
      throw new Error('startRun requires a non-empty string "goal".');
    }

    const runId = randomUUID();
    const run = {
      runId,
      goal,
      actor,
      context: structuredClone(context),
      status: RunStatus.PLANNING,
      goalSummary: null,
      reasoning: null,
      plannerMode: null,
      steps: [],
      stepOutputs: {},
      pendingApproval: null,
      error: null,
      auditLog: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this._appendAudit(run, 'RUN_STARTED', { actor, goal });
    this.runs.set(runId, run);

    try {
      const availableTools = this.toolRegistry.listMetadata();
      const plan = await this.planner.plan({ goal, context: run.context, availableTools });

      run.goalSummary = plan.goalSummary;
      run.reasoning = plan.reasoning;
      run.plannerMode = plan.plannerMode ?? 'primary';
      run.steps = plan.steps.map((step) => {
        const isFn = typeof step.args === 'function';
        if (isFn) {
          this.stepResolvers.set(`${runId}:${step.id}`, step.args);
        }
        return {
          ...step,
          args: isFn ? null : structuredClone(step.args ?? {}),
          status: StepStatus.PENDING,
          output: null,
          approvalId: null,
          error: null,
        };
      });

      this._appendAudit(run, 'PLAN_CREATED', {
        plannerMode: run.plannerMode,
        stepCount: run.steps.length,
        ...(plan.fallbackReason ? { fallbackReason: plan.fallbackReason } : {}),
      });

      run.status = RunStatus.EXECUTING;
      return await this._continueExecution(run, 0);
    } catch (error) {
      return this._failRun(run, error);
    }
  }

  /**
   * Resume a paused run after a human submits APPROVE or REJECT at the ApprovalGate.
   */
  async resumeAfterDecision({
    runId,
    approvalId,
    decision,
    actor = 'human-reviewer',
    editedArgs = null,
    note = '',
    continueOnReject = false,
  }) {
    const run = this.runs.get(runId);
    if (!run) {
      throw new Error(`Run "${runId}" not found.`);
    }
    if (run.status !== RunStatus.AWAITING_APPROVAL || !run.pendingApproval) {
      throw new Error(`Run "${runId}" is not awaiting approval (current status: ${run.status}).`);
    }
    if (run.pendingApproval.approvalId !== approvalId) {
      throw new Error(`Approval ID "${approvalId}" does not match active checkpoint for run "${runId}".`);
    }

    const stepIndex = run.steps.findIndex((s) => s.id === run.pendingApproval.stepId);
    const step = run.steps[stepIndex];

    const ticket = this.approvalGate.decide(approvalId, { decision, actor, editedArgs, note });
    this._appendAudit(run, 'APPROVAL_DECIDED', {
      approvalId,
      stepId: step.id,
      decision: ticket.status,
      actor,
      note,
      editedArgs: editedArgs ?? null,
    });

    run.pendingApproval = null;

    if (decision === 'REJECT') {
      step.status = StepStatus.REJECTED;
      this._appendAudit(run, 'ACTION_BLOCKED_BY_HUMAN', {
        stepId: step.id,
        toolName: step.toolName,
        actor,
        note,
      });

      if (!continueOnReject) {
        run.status = RunStatus.REJECTED;
        run.updatedAt = new Date().toISOString();
        return structuredClone(run);
      }
      run.status = RunStatus.EXECUTING;
      return await this._continueExecution(run, stepIndex + 1);
    }

    // decision === 'APPROVE': execute the gated tool using finalArgs (including any human edits)
    try {
      step.status = StepStatus.APPROVED;
      run.status = RunStatus.EXECUTING;
      await this._executeStep(run, step, ticket.finalArgs);
      return await this._continueExecution(run, stepIndex + 1);
    } catch (error) {
      return this._failRun(run, error, step);
    }
  }

  /**
   * Read the latest state and immutable audit log of a run.
   */
  getRun(runId) {
    const run = this.runs.get(runId);
    return run ? structuredClone(run) : null;
  }

  async _continueExecution(run, startIndex) {
    for (let i = startIndex; i < run.steps.length; i += 1) {
      const step = run.steps[i];
      try {
        const tool = this.toolRegistry.get(step.toolName);
        const resolver = this.stepResolvers.get(`${run.runId}:${step.id}`);
        const resolvedArgs = resolver
          ? resolver({ context: run.context, previousOutputs: run.stepOutputs })
          : step.args ?? {};
        step.args = structuredClone(resolvedArgs);

        const skipReason = tool.shouldSkip
          ? await tool.shouldSkip(resolvedArgs, {
              context: run.context,
              previousOutputs: run.stepOutputs,
            })
          : null;

        if (skipReason) {
          step.status = StepStatus.COMPLETED;
          step.output = { skipped: true, reason: String(skipReason) };
          run.stepOutputs[step.id] = step.output;
          run.updatedAt = new Date().toISOString();
          this._appendAudit(run, 'STEP_SKIPPED', {
            stepId: step.id,
            toolName: step.toolName,
            reason: String(skipReason),
          });
          continue;
        }

        if (tool.riskLevel === RiskLevel.HIGH) {
          step.status = StepStatus.AWAITING_APPROVAL;
          const checkpoint = this.approvalGate.createCheckpoint({
            runId: run.runId,
            stepId: step.id,
            toolName: step.toolName,
            proposedArgs: resolvedArgs,
            reasoning: step.rationale || run.reasoning,
            impactSummary: step.impactSummary || `Membutuhkan otorisasi sebelum menjalankan ${step.toolName}`,
          });

          step.approvalId = checkpoint.approvalId;
          run.pendingApproval = checkpoint;
          run.status = RunStatus.AWAITING_APPROVAL;
          this._appendAudit(run, 'APPROVAL_REQUESTED', {
            approvalId: checkpoint.approvalId,
            stepId: step.id,
            toolName: step.toolName,
            proposedArgs: checkpoint.proposedArgs,
          });
          run.updatedAt = new Date().toISOString();
          return structuredClone(run);
        }

        await this._executeStep(run, step, resolvedArgs);
      } catch (error) {
        return this._failRun(run, error, step);
      }
    }

    run.status = RunStatus.COMPLETED;
    run.updatedAt = new Date().toISOString();
    this._appendAudit(run, 'RUN_COMPLETED', { completedSteps: run.steps.length });
    return structuredClone(run);
  }

  async _executeStep(run, step, args) {
    step.status = StepStatus.RUNNING;
    const result = await this.toolRegistry.execute(step.toolName, args, {
      runId: run.runId,
      stepId: step.id,
      goal: run.goal,
      context: run.context,
      previousOutputs: run.stepOutputs,
    });

    step.output = result.output;
    step.status = StepStatus.COMPLETED;
    run.stepOutputs[step.id] = result.output;
    run.updatedAt = new Date().toISOString();

    this._appendAudit(run, 'TOOL_EXECUTED', {
      stepId: step.id,
      toolName: step.toolName,
      riskLevel: result.riskLevel,
      durationMs: result.durationMs,
    });
  }

  _failRun(run, error, step = null) {
    if (step) {
      step.status = StepStatus.FAILED;
      step.error = error.message;
    }
    run.status = RunStatus.FAILED;
    run.error = error.message;
    run.updatedAt = new Date().toISOString();
    this._appendAudit(run, 'RUN_FAILED', {
      stepId: step?.id ?? null,
      error: error.message,
    });
    return structuredClone(run);
  }

  _appendAudit(run, eventType, details) {
    run.auditLog.push({
      seq: run.auditLog.length + 1,
      timestamp: new Date().toISOString(),
      eventType,
      details: structuredClone(details),
    });
  }
}
