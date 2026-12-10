/**
 * Deterministic task decomposition planner (Pillar 2 fallback).
 * Guarantees offline testability and 100% reliable live demos even without LLM quota.
 */
export class RuleBasedFallbackPlanner {
  /**
   * @param {(input: { goal: string, context: object, availableTools: Array<object> }) => object} planBuilder
   */
  constructor(planBuilder) {
    if (typeof planBuilder !== 'function') {
      throw new Error('RuleBasedFallbackPlanner requires a planBuilder function.');
    }
    this.planBuilder = planBuilder;
  }

  async plan({ goal, context = {}, availableTools = [] }) {
    const result = await this.planBuilder({ goal, context, availableTools });
    return normalizePlan(result, goal);
  }
}

/**
 * Gemini REST API planner adapter for dynamic Reasoning & Task Decomposition (Pillar 2).
 * Automatically falls back to RuleBasedFallbackPlanner if API key is missing or request fails.
 */
export class GeminiPlannerAdapter {
  /**
   * @param {object} [options]
   * @param {string} [options.apiKey]
   * @param {string} [options.model]
   * @param {RuleBasedFallbackPlanner} [options.fallbackPlanner]
   * @param {boolean} [options.allowFallback]
   * @param {typeof fetch} [options.fetchImpl]
   */
  constructor(options = {}) {
    this.apiKey = options.apiKey ?? process.env.GEMINI_API_KEY ?? '';
    this.model = options.model ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
    this.fallbackPlanner = options.fallbackPlanner ?? null;
    this.allowFallback = options.allowFallback ?? true;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
  }

  async plan({ goal, context = {}, availableTools = [] }) {
    if (!this.apiKey) {
      return this._runFallback({ goal, context, availableTools }, 'GEMINI_API_KEY is not configured');
    }

    const systemPrompt = [
      'You are a task-decomposition planner for an agentic workflow system.',
      'Return valid JSON matching: {"goalSummary": string, "reasoning": string, "steps": [{"id": string, "title": string, "toolName": string, "args": object, "rationale": string}]}.',
      'Only use tools from the provided catalog. Never invent tool names.',
    ].join(' ');

    const userPrompt = JSON.stringify({
      goal,
      context,
      availableTools,
    });

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    try {
      const response = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini API responded with HTTP ${response.status}`);
      }

      const payload = await response.json();
      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error('Gemini API returned empty candidate text');
      }

      const parsed = JSON.parse(rawText);
      return normalizePlan(parsed, goal);
    } catch (error) {
      return this._runFallback({ goal, context, availableTools }, error.message);
    }
  }

  async _runFallback(input, reason) {
    if (this.allowFallback && this.fallbackPlanner) {
      const fallbackPlan = await this.fallbackPlanner.plan(input);
      return {
        ...fallbackPlan,
        plannerMode: 'fallback',
        fallbackReason: reason,
      };
    }
    throw new Error(`Planner failed and no fallback is enabled: ${reason}`);
  }
}

function normalizePlan(plan, goal) {
  if (!plan || !Array.isArray(plan.steps) || plan.steps.length === 0) {
    throw new Error('Planner must return at least one step.');
  }
  return {
    goalSummary: plan.goalSummary ?? goal,
    reasoning: plan.reasoning ?? '',
    plannerMode: plan.plannerMode ?? 'primary',
    ...(plan.fallbackReason ? { fallbackReason: plan.fallbackReason } : {}),
    steps: plan.steps.map((step, index) => ({
      id: step.id ?? `step-${index + 1}`,
      title: step.title ?? step.toolName,
      toolName: step.toolName,
      args: step.args ?? {},
      rationale: step.rationale ?? '',
      impactSummary: step.impactSummary ?? null,
    })),
  };
}
