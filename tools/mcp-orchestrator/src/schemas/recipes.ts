import { z } from 'zod';

// Configures individual subagent properties
export const SubagentConfigSchema = z.object({
  role: z.string().describe("Specific role description (e.g. CodeQA, PM)"),
  model: z.enum([
    'gpt-5.3-codex',
    'gpt-5.2',
    'gpt-5.1-codex-max',
    'gemini-3.5-flash',
    'claude-3-opus',
    'claude-3-haiku',
    'claude-opus-4-6',
    'claude-sonnet-4-6',
    'claude-haiku-4-5'
  ]).describe("Model matching task needs"),
  temperature: z.number().min(0).max(1).default(0.3).describe("Model inference temperature"),
  skills: z.array(z.string()).describe("List of skills to bind"),
  documentation: z.array(z.string()).describe("Paths to markdown reference documentation"),
  permissions: z.array(z.string()).describe("Direct command permission boundaries")
});

// Skill card schema — matches the JSON files in skill-cards/
export const SkillCardSchema = z.object({
  role: z.string(),
  model: z.string(),
  temperature: z.number().min(0).max(1).default(0.3),
  systemInstructions: z.string(),
  requiredScripts: z.array(z.string()).default([]),
  requiredTools: z.array(z.string()).default([]),
  contextDocs: z.array(z.string()).default([]),
  maxConcurrent: z.number().int().positive().default(1),
  escalationTarget: z.string().nullable().default(null)
});

export type SkillCard = z.infer<typeof SkillCardSchema>;

// Defines target validation gates for each phase
export const PhaseGatesSchema = z.object({
  lints: z.boolean().default(true),
  tests: z.boolean().default(true),
  visualQA: z.boolean().default(false),
  customVerificationScript: z.string().optional()
});

// A single phase of development
export const PhasePlanSchema = z.object({
  phaseId: z.number(),
  name: z.string(),
  description: z.string(),
  subagents: z.array(SubagentConfigSchema),
  gates: PhaseGatesSchema,
  temporaryTools: z.array(z.object({
    name: z.string(),
    description: z.string(),
    inputSchema: z.record(z.any()),
    implementationCode: z.string().describe("Executable JS code block containing execute function")
  })).default([])
});

// The top-level harness plan
export const ActionPlanSchema = z.object({
  northStarOutcome: z.string(),
  phases: z.array(PhasePlanSchema)
});
