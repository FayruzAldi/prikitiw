import { RiskLevel } from './types.js';

const VALID_RISK_LEVELS = new Set(Object.values(RiskLevel));

/**
 * Structured registry for deterministic tool calling / action execution (Pillar 3).
 * Validates tool definitions, required arguments, and measures execution duration.
 */
export class ToolRegistry {
  constructor() {
    /** @type {Map<string, object>} */
    this.tools = new Map();
  }

  /**
   * Register a callable tool with its risk classification and argument schema.
   * @param {object} toolDef
   */
  register(toolDef) {
    if (!toolDef || typeof toolDef !== 'object') {
      throw new Error('Tool definition must be an object.');
    }
    const {
      name,
      description,
      riskLevel = RiskLevel.LOW,
      requiredArgs = [],
      shouldSkip = null,
      execute,
    } = toolDef;

    if (!name || typeof name !== 'string') {
      throw new Error('Tool definition requires a non-empty string "name".');
    }
    if (!description || typeof description !== 'string') {
      throw new Error(`Tool "${name}" requires a string "description".`);
    }
    if (!VALID_RISK_LEVELS.has(riskLevel)) {
      throw new Error(`Tool "${name}" has invalid riskLevel "${riskLevel}".`);
    }
    if (!Array.isArray(requiredArgs)) {
      throw new Error(`Tool "${name}" requiredArgs must be an array.`);
    }
    if (typeof execute !== 'function') {
      throw new Error(`Tool "${name}" requires an "execute" function.`);
    }

    this.tools.set(name, {
      name,
      description,
      riskLevel,
      requiredArgs: [...requiredArgs],
      shouldSkip: typeof shouldSkip === 'function' ? shouldSkip : null,
      execute,
    });

    return this;
  }

  /**
   * Retrieve a registered tool definition or throw if missing.
   * @param {string} name
   */
  get(name) {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Tool "${name}" is not registered.`);
    }
    return tool;
  }

  /**
   * Export serializable metadata for planner prompts and UI inspection.
   */
  listMetadata() {
    return Array.from(this.tools.values()).map(({ name, description, riskLevel, requiredArgs }) => ({
      name,
      description,
      riskLevel,
      requiredArgs,
    }));
  }

  /**
   * Validate required arguments and execute a registered tool.
   * @param {string} name
   * @param {Record<string, any>} args
   * @param {Record<string, any>} context
   */
  async execute(name, args = {}, context = {}) {
    const tool = this.get(name);
    const safeArgs = args && typeof args === 'object' ? args : {};

    const missingArgs = tool.requiredArgs.filter(
      (key) => safeArgs[key] === undefined || safeArgs[key] === null || safeArgs[key] === ''
    );
    if (missingArgs.length > 0) {
      throw new Error(`Tool "${name}" missing required argument(s): ${missingArgs.join(', ')}`);
    }

    const startedAt = Date.now();
    const output = await tool.execute(safeArgs, context);
    const durationMs = Date.now() - startedAt;

    return {
      ok: true,
      toolName: name,
      riskLevel: tool.riskLevel,
      durationMs,
      output,
    };
  }
}
