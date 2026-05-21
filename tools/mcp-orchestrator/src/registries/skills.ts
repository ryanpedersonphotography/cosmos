import * as fs from 'fs';
import * as path from 'path';
import { SkillCardSchema } from '../schemas/recipes';
import type { SkillCard } from '../schemas/recipes';

export interface AgentProfile {
  role: string;
  model: string;
  temperature: number;
  systemInstructions: string;
  requiredScripts: string[];
  requiredTools: string[];
  contextDocs: string[];
  maxConcurrent: number;
  escalationTarget: string | null;
}

export class SkillRegistry {
  private profiles: Map<string, AgentProfile> = new Map();
  private skillCardsDir: string;

  constructor(packageRoot?: string) {
    const root = packageRoot || path.resolve(__dirname, '../..');
    this.skillCardsDir = path.join(root, 'skill-cards');
    this.loadFromDisk();
  }

  /**
   * Scans skill-cards/ directory and loads all .json files.
   * Falls back to hardcoded defaults if directory doesn't exist.
   */
  private loadFromDisk(): void {
    if (fs.existsSync(this.skillCardsDir)) {
      const files = fs.readdirSync(this.skillCardsDir).filter(f => f.endsWith('.json'));
      for (const file of files) {
        try {
          const raw = fs.readFileSync(path.join(this.skillCardsDir, file), 'utf8');
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          const validated: SkillCard = SkillCardSchema.parse(parsed);
          this.profiles.set(validated.role, validated);
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'unknown';
          console.error(`[SkillRegistry] Failed to load ${file}: ${message}`);
        }
      }
    }

    // Register hardcoded defaults only if not loaded from disk
    if (this.profiles.size === 0) {
      this.registerDefaults();
    }
  }

  private registerDefaults(): void {
    this.profiles.set('PM', {
      role: 'PM',
      model: 'claude-3-opus',
      temperature: 0.4,
      systemInstructions: 'You are the Project Manager agent. Your role is to break down goals into phase-specific action plans, track phase outputs against gates, generate handoff files (handoff.md), and compile friction logs for human developers.',
      requiredScripts: [],
      requiredTools: ['get_phase_status', 'log_friction', 'advance_phase'],
      contextDocs: ['contract'],
      maxConcurrent: 1,
      escalationTarget: null
    });

    this.profiles.set('CodeQA', {
      role: 'CodeQA',
      model: 'gpt-5.3-codex',
      temperature: 0.2,
      systemInstructions: 'You are the Code QA agent. Your role is to run tests, examine ESLint and TypeScript compilation issues, look for deprecated or unused directives, and report any code quality regressions.',
      requiredScripts: ['npx nx run-many -t lint,test --parallel=3'],
      requiredTools: ['search_registry'],
      contextDocs: ['boundaries'],
      maxConcurrent: 2,
      escalationTarget: 'PM'
    });

    this.profiles.set('ContractEnforcer', {
      role: 'ContractEnforcer',
      model: 'gpt-5.3-codex',
      temperature: 0.1,
      systemInstructions: 'You are the Contract Enforcer agent. Your role is to audit gate outputs at the end of each phase, block active transitions until all rules (lints, tests, compile gates) are verified, and maintain the project script helper library.',
      requiredScripts: ['node tools/mcp-orchestrator/dist/enforcer.js'],
      requiredTools: ['run_gate_check', 'get_phase_status'],
      contextDocs: ['contract', 'boundaries'],
      maxConcurrent: 1,
      escalationTarget: 'PM'
    });

    this.profiles.set('AdversarialCritic', {
      role: 'AdversarialCritic',
      model: 'gpt-5.1-codex-max',
      temperature: 0.3,
      systemInstructions: 'You are the Adversarial Critic agent. Your role is to perform strict, negative-testing audits on code modifications. You actively search for security flaws, race conditions in React hooks, memory leaks, and module boundary crossings.',
      requiredScripts: ['codex exec -s read-only -m gpt-5.3-codex -c model_reasoning_effort=high'],
      requiredTools: ['search_registry', 'get_documentation'],
      contextDocs: ['boundaries'],
      maxConcurrent: 1,
      escalationTarget: 'ContractEnforcer'
    });

    this.profiles.set('VisualQA', {
      role: 'VisualQA',
      model: 'gpt-5.1-codex-max',
      temperature: 0.2,
      systemInstructions: 'You are the Visual QA agent. Your role is to run Playwright headlessly, capture screenshot artifacts of modified UI surfaces, check console logs for rendering warnings/exceptions, and verify page layout transitions.',
      requiredScripts: ['npx playwright test'],
      requiredTools: ['get_documentation'],
      contextDocs: ['primitives'],
      maxConcurrent: 1,
      escalationTarget: 'PM'
    });
  }

  public loadProfile(role: string): AgentProfile {
    const profile = this.profiles.get(role);
    if (!profile) throw new Error(`Role profile not registered: ${role}`);
    return profile;
  }

  public listProfiles(): string[] {
    return Array.from(this.profiles.keys());
  }

  public getAllProfiles(): AgentProfile[] {
    return Array.from(this.profiles.values());
  }
}
