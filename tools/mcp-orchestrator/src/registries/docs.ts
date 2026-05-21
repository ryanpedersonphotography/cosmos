import * as fs from 'fs';
import * as path from 'path';

interface SkillEntry {
  name: string;
  description: string;
  model: string;
  keywords: string[];
}

interface ToolEntry {
  name: string;
  description: string;
  keywords: string[];
}

interface DocEntry {
  topic: string;
  description: string;
  keywords: string[];
}

interface RecipeEntry {
  name: string;
  description: string;
  keywords: string[];
}

interface TeamEntry {
  name: string;
  description: string;
  members: string[];
  keywords: string[];
}

interface RegistryData {
  skills?: SkillEntry[];
  tools?: ToolEntry[];
  docs?: DocEntry[];
  recipes?: RecipeEntry[];
  teams?: TeamEntry[];
}

export class DocRegistry {
  private workspaceRoot: string;
  private shellSystemExpertDir = '/Users/ryanpederson/Cosmos/shell-system-expert-plugin/skills/shell-system-expert/references';
  private registryJsonPath: string;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
    this.registryJsonPath = path.join(workspaceRoot, 'tools/mcp-orchestrator/semantic-registry.json');
  }

  /**
   * Dynamically retrieves the content of the document matching the given topic.
   */
  public getDoc(topic: string): string {
    const cleanTopic = topic.toLowerCase().trim();
    let targetPath = '';

    if (cleanTopic === 'boundaries' || cleanTopic === 'eslint' || cleanTopic === 'imports') {
      targetPath = path.join(this.workspaceRoot, 'eslint.config.js');
    } else if (cleanTopic === 'contract' || cleanTopic === 'agents' || cleanTopic === 'rules') {
      targetPath = path.join(this.workspaceRoot, 'AGENTS.md');
    } else if (cleanTopic === 'primitives' || cleanTopic === 'cheatsheet' || cleanTopic === 'components') {
      targetPath = path.join(this.shellSystemExpertDir, 'primitive-cheatsheet.md');
    } else if (cleanTopic === 'recipes' || cleanTopic === 'composition' || cleanTopic === 'examples') {
      targetPath = path.join(this.shellSystemExpertDir, 'composition-recipes.md');
    } else if (cleanTopic === 'tool' || cleanTopic === 'packaging' || cleanTopic === 'lib') {
      targetPath = path.join(this.shellSystemExpertDir, 'tool-as-lib.md');
    } else if (cleanTopic === 'nextjs' || cleanTopic === 'next') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/nextjs-ref.md');
    } else if (cleanTopic === 'vite' || cleanTopic === 'build') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/vite-ref.md');
    } else if (cleanTopic === 'dockview' || cleanTopic === 'panels' || cleanTopic === 'dock') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/dockview-ref.md');
    } else if (cleanTopic === 'reactflow' || cleanTopic === 'xyflow' || cleanTopic === 'nodemap') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/reactflow-ref.md');
    } else if (cleanTopic === 'nestjs' || cleanTopic === 'nest' || cleanTopic === 'backend') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/nestjs-ref.md');
    } else if (cleanTopic === 'style-dictionary' || cleanTopic === 'tokens' || cleanTopic === 'themes') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/style-dictionary-ref.md');
    } else if (cleanTopic === 'playwright' || cleanTopic === 'e2e' || cleanTopic === 'smoke') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/playwright-ref.md');
    } else if (cleanTopic === 'postgres' || cleanTopic === 'database' || cleanTopic === 'sql') {
      targetPath = path.join(this.workspaceRoot, 'tools/mcp-orchestrator/docs/postgres-ref.md');
    } else {
      return `[CMAO DocRegistry] No document registered for topic: '${topic}'. Available topics are: boundaries, contract, primitives, recipes, tool, nextjs, vite, dockview, reactflow, nestjs, style-dictionary, playwright, postgres.`;
    }

    try {
      if (fs.existsSync(targetPath)) {
        const rawContent = fs.readFileSync(targetPath, 'utf8');
        const lines = rawContent.split('\n');
        if (lines.length > 1200) {
          return lines.slice(0, 1200).join('\n') + '\n\n... [Truncated for Context Optimizations] ...';
        }
        return rawContent;
      } else {
        return `[CMAO DocRegistry] Path not found: '${targetPath}'. Ensure files are pre-staged in local directory.`;
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'unknown';
      return `[CMAO DocRegistry] Failed to read document for topic '${topic}': ${message}`;
    }
  }

  /**
   * Searches the semantic-registry.json database for matching terms.
   */
  public searchRegistry(query: string): string {
    try {
      if (!fs.existsSync(this.registryJsonPath)) {
        return `[CMAO DocRegistry] Semantic registry database not found at ${this.registryJsonPath}`;
      }
      const raw = fs.readFileSync(this.registryJsonPath, 'utf8');
      const data: RegistryData = JSON.parse(raw);
      const lowerQuery = query.toLowerCase().trim();
      
      const results: { skills: SkillEntry[]; tools: ToolEntry[]; docs: DocEntry[] } = {
        skills: [],
        tools: [],
        docs: []
      };

      if (data.skills) {
        results.skills = data.skills.filter((s) => 
          s.name.toLowerCase().includes(lowerQuery) || 
          s.description.toLowerCase().includes(lowerQuery) ||
          s.keywords.some((k) => k.toLowerCase().includes(lowerQuery))
        );
      }

      if (data.tools) {
        results.tools = data.tools.filter((t) => 
          t.name.toLowerCase().includes(lowerQuery) || 
          t.description.toLowerCase().includes(lowerQuery) ||
          t.keywords.some((k) => k.toLowerCase().includes(lowerQuery))
        );
      }

      if (data.docs) {
        results.docs = data.docs.filter((d) =>
          d.topic.toLowerCase().includes(lowerQuery) ||
          d.description.toLowerCase().includes(lowerQuery) ||
          d.keywords.some((k) => k.toLowerCase().includes(lowerQuery))
        );
      }

      const recipes = (data.recipes ?? []).filter((r) =>
        r.name.toLowerCase().includes(lowerQuery) ||
        r.description.toLowerCase().includes(lowerQuery) ||
        r.keywords.some((k) => k.toLowerCase().includes(lowerQuery))
      );

      const teams = (data.teams ?? []).filter((t) =>
        t.name.toLowerCase().includes(lowerQuery) ||
        t.description.toLowerCase().includes(lowerQuery) ||
        t.keywords.some((k) => k.toLowerCase().includes(lowerQuery))
      );

      return JSON.stringify({ ...results, recipes, teams }, null, 2);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'unknown';
      return `[CMAO DocRegistry] Error searching registry: ${message}`;
    }
  }
}
