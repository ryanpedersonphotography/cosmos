import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import * as path from 'path';
import * as fs from 'fs';
import { DynamicToolLoader } from './dynamic-loader';
import { SkillRegistry } from './registries/skills';
import { DocRegistry } from './registries/docs';
import { checkPhaseGates } from './enforcer';

const server = new Server(
  { name: 'cosmos-mcp-orchestrator', version: '2.0.0' },
  { capabilities: { tools: {} } }
);

const packageRoot = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(packageRoot, '../..');
const loader = new DynamicToolLoader(packageRoot);
const skillRegistry = new SkillRegistry(packageRoot);
const docRegistry = new DocRegistry(workspaceRoot);

// Active agent tracking
interface TrackedAgent {
  id: string;
  role: string;
  task: string;
  status: 'running' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  result?: string;
}

const activeAgents: Map<string, TrackedAgent> = new Map();
let agentCounter = 0;

const staticTools = [
  // --- Registry & Discovery ---
  {
    name: 'search_registry',
    description: 'Search the semantic catalog of skills, tools, docs, recipes, and teams by keyword.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search term or keyword' }
      },
      required: ['query']
    }
  },
  {
    name: 'list_skills',
    description: 'List all available skill card names with their models and escalation targets.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'get_subagent_profile',
    description: 'Retrieve a full skill card to configure a new subagent.',
    inputSchema: {
      type: 'object',
      properties: {
        role: { type: 'string', description: 'Role name (e.g. PM, CodeQA, Architect)' }
      },
      required: ['role']
    }
  },
  {
    name: 'get_documentation',
    description: 'Query the docs registry for technical rules and recipes.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Documentation topic (boundaries, contract, primitives, recipes, tool)' }
      },
      required: ['topic']
    }
  },

  // --- Dynamic Tool Lifecycle ---
  {
    name: 'register_dynamic_tool',
    description: 'Create and hot-load a temporary JS tool at runtime.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Unique alphanumeric tool name' },
        description: { type: 'string', description: 'What this tool does' },
        inputSchema: { type: 'object', description: 'JSON Schema describing arguments' },
        implementationCode: { type: 'string', description: 'JS code for the async execute function body' }
      },
      required: ['name', 'inputSchema', 'implementationCode']
    }
  },
  {
    name: 'archive_dynamic_tool',
    description: 'Dismount and archive a dynamic tool to free context.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'The dynamic tool name to archive' }
      },
      required: ['name']
    }
  },
  {
    name: 'list_dynamic_tools',
    description: 'List all currently loaded dynamic tools and available archived tools.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'restore_archived_tool',
    description: 'Restore a previously archived tool back to active state.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Base name of the archived tool to restore' }
      },
      required: ['name']
    }
  },

  // --- Agent Lifecycle ---
  {
    name: 'spawn_agent',
    description: 'Register and track a new subagent with a skill card and task assignment.',
    inputSchema: {
      type: 'object',
      properties: {
        role: { type: 'string', description: 'Skill card role name' },
        task: { type: 'string', description: 'Task description for the agent' }
      },
      required: ['role', 'task']
    }
  },
  {
    name: 'list_agents',
    description: 'List all tracked agents and their current status.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'send_to_agent',
    description: 'Send a message or updated task to a running agent.',
    inputSchema: {
      type: 'object',
      properties: {
        agentId: { type: 'string', description: 'Agent ID returned from spawn_agent' },
        message: { type: 'string', description: 'Message or task update to send' }
      },
      required: ['agentId', 'message']
    }
  },
  {
    name: 'terminate_agent',
    description: 'Mark an agent as completed or failed and record its result.',
    inputSchema: {
      type: 'object',
      properties: {
        agentId: { type: 'string', description: 'Agent ID to terminate' },
        status: { type: 'string', enum: ['completed', 'failed'], description: 'Final status' },
        result: { type: 'string', description: 'Summary of what the agent accomplished or why it failed' }
      },
      required: ['agentId', 'status']
    }
  },

  // --- Phase & Gate Management ---
  {
    name: 'get_phase_status',
    description: 'Read handoff.md metadata and return current phase, total phases, and gate status.',
    inputSchema: {
      type: 'object',
      properties: {
        handoffPath: { type: 'string', description: 'Path to handoff.md (defaults to workspace root)' }
      }
    }
  },
  {
    name: 'run_gate_check',
    description: 'Trigger the enforcer to evaluate gates for the current phase.',
    inputSchema: {
      type: 'object',
      properties: {
        handoffPath: { type: 'string', description: 'Path to handoff.md (defaults to workspace root)' }
      }
    }
  },
  {
    name: 'advance_phase',
    description: 'Manually promote the handoff to the next phase without running gate checks.',
    inputSchema: {
      type: 'object',
      properties: {
        handoffPath: { type: 'string', description: 'Path to handoff.md (defaults to workspace root)' }
      }
    }
  },
  {
    name: 'log_friction',
    description: 'Append a friction note to the handoff friction library.',
    inputSchema: {
      type: 'object',
      properties: {
        handoffPath: { type: 'string', description: 'Path to handoff.md (defaults to workspace root)' },
        note: { type: 'string', description: 'Friction note to log' }
      },
      required: ['note']
    }
  }
];

// --- Tool Handlers ---

function resolveHandoffPath(args: Record<string, unknown>): string {
  return typeof args.handoffPath === 'string'
    ? path.resolve(args.handoffPath)
    : path.resolve(workspaceRoot, 'handoff.md');
}

function readHandoffMetadata(handoffPath: string): { activePhase: number; totalPhases: number } | null {
  if (!fs.existsSync(handoffPath)) return null;
  const content = fs.readFileSync(handoffPath, 'utf8');
  const match = content.match(/<!--\s*({.*?})\s*-->/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]) as { activePhase: number; totalPhases: number };
  } catch {
    return null;
  }
}

function handleTool(name: string, args: Record<string, unknown>): { text: string } | { error: string } | null {
  // --- Registry & Discovery ---
  if (name === 'search_registry') {
    return { text: docRegistry.searchRegistry(args.query as string) };
  }

  if (name === 'list_skills') {
    const profiles = skillRegistry.getAllProfiles();
    const summary = profiles.map(p => ({
      role: p.role,
      model: p.model,
      temperature: p.temperature,
      escalationTarget: p.escalationTarget,
      maxConcurrent: p.maxConcurrent
    }));
    return { text: JSON.stringify(summary, null, 2) };
  }

  if (name === 'get_subagent_profile') {
    try {
      const profile = skillRegistry.loadProfile(args.role as string);
      return { text: JSON.stringify(profile, null, 2) };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'unknown';
      return { error: message };
    }
  }

  if (name === 'get_documentation') {
    return { text: docRegistry.getDoc(args.topic as string) };
  }

  // --- Dynamic Tool Lifecycle ---
  if (name === 'register_dynamic_tool') {
    const tName = args.name as string;
    const desc = (args.description as string) || '';
    const schema = args.inputSchema;
    const code = args.implementationCode as string;

    const fileContent = `
module.exports = {
  name: ${JSON.stringify(tName)},
  description: ${JSON.stringify(desc)},
  inputSchema: ${JSON.stringify(schema, null, 2)},
  execute: ${code}
};
    `;
    const filePath = path.join(packageRoot, 'dynamic-tools', `${tName}.js`);
    fs.writeFileSync(filePath, fileContent, 'utf-8');

    const loaded = loader.loadToolFile(filePath);
    if (!loaded) return { error: `Failed to compile or load tool: ${tName}` };
    return { text: `Tool '${tName}' registered and hot-loaded.` };
  }

  if (name === 'archive_dynamic_tool') {
    const targetName = args.name as string;
    const archived = loader.archiveTool(targetName);
    return { text: archived
      ? `Tool '${targetName}' archived.`
      : `Tool '${targetName}' was not active but has been dismounted.` };
  }

  if (name === 'list_dynamic_tools') {
    const active = loader.getTools().map(t => ({ name: t.name, description: t.description }));
    const archived = loader.listArchivedTools();
    return { text: JSON.stringify({ active, archived }, null, 2) };
  }

  if (name === 'restore_archived_tool') {
    const restored = loader.restoreArchivedTool(args.name as string);
    if (!restored) return { error: `No archived tool found matching: ${args.name}` };
    return { text: `Tool '${restored.name}' restored from archive and reloaded.` };
  }

  // --- Agent Lifecycle ---
  if (name === 'spawn_agent') {
    const role = args.role as string;
    const task = args.task as string;

    try {
      skillRegistry.loadProfile(role);
    } catch {
      return { error: `Unknown role: ${role}. Use list_skills to see available roles.` };
    }

    agentCounter++;
    const id = `agent-${agentCounter}`;
    const agent: TrackedAgent = {
      id,
      role,
      task,
      status: 'running',
      startedAt: new Date().toISOString()
    };
    activeAgents.set(id, agent);
    return { text: JSON.stringify({ id, role, task, status: 'running' }, null, 2) };
  }

  if (name === 'list_agents') {
    const agents = Array.from(activeAgents.values());
    return { text: JSON.stringify(agents, null, 2) };
  }

  if (name === 'send_to_agent') {
    const agentId = args.agentId as string;
    const message = args.message as string;
    const agent = activeAgents.get(agentId);
    if (!agent) return { error: `Agent not found: ${agentId}` };
    if (agent.status !== 'running') return { error: `Agent ${agentId} is ${agent.status}, not running.` };
    agent.task = message;
    return { text: `Message sent to ${agentId} (${agent.role}): task updated.` };
  }

  if (name === 'terminate_agent') {
    const agentId = args.agentId as string;
    const status = args.status as 'completed' | 'failed';
    const result = args.result as string | undefined;
    const agent = activeAgents.get(agentId);
    if (!agent) return { error: `Agent not found: ${agentId}` };
    agent.status = status;
    agent.completedAt = new Date().toISOString();
    if (result) agent.result = result;
    return { text: JSON.stringify(agent, null, 2) };
  }

  // --- Phase & Gate Management ---
  if (name === 'get_phase_status') {
    const hp = resolveHandoffPath(args);
    const metadata = readHandoffMetadata(hp);
    if (!metadata) return { text: `No handoff.md found at ${hp}. No active plan.` };
    return { text: JSON.stringify({ path: hp, ...metadata }, null, 2) };
  }

  if (name === 'run_gate_check') {
    const hp = resolveHandoffPath(args);
    try {
      const passed = checkPhaseGates(hp);
      return { text: passed ? 'Gate check PASSED. Phase advanced.' : 'Gate check FAILED. See friction log in handoff.md.' };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'unknown';
      return { error: `Gate check error: ${message}` };
    }
  }

  if (name === 'advance_phase') {
    const hp = resolveHandoffPath(args);
    const metadata = readHandoffMetadata(hp);
    if (!metadata) return { error: `No handoff.md found at ${hp}.` };
    if (metadata.activePhase >= metadata.totalPhases) {
      return { text: `Already at final phase (${metadata.activePhase}/${metadata.totalPhases}).` };
    }
    const content = fs.readFileSync(hp, 'utf8');
    const match = content.match(/<!--\s*({.*?})\s*-->/);
    if (!match) return { error: 'Metadata block not found in handoff.md.' };
    const next = metadata.activePhase + 1;
    const updated = content.replace(
      match[0],
      `<!-- { "activePhase": ${next}, "totalPhases": ${metadata.totalPhases} } -->`
    );
    fs.writeFileSync(hp, updated, 'utf8');
    return { text: `Advanced from phase ${metadata.activePhase} to phase ${next}.` };
  }

  if (name === 'log_friction') {
    const hp = resolveHandoffPath(args);
    const note = args.note as string;
    if (!fs.existsSync(hp)) return { error: `No handoff.md found at ${hp}.` };
    const content = fs.readFileSync(hp, 'utf8');
    const frictionItem = `\n* **[${new Date().toISOString()}]:** ${note}\n`;
    const frictionIdx = content.indexOf('## Friction & Remediation Library');
    if (frictionIdx === -1) {
      fs.appendFileSync(hp, `\n\n## Friction & Remediation Library\n${frictionItem}`);
    } else {
      const insertAt = frictionIdx + '## Friction & Remediation Library'.length;
      const newContent = content.slice(0, insertAt) + frictionItem + content.slice(insertAt);
      fs.writeFileSync(hp, newContent, 'utf-8');
    }
    return { text: `Friction note logged to ${hp}.` };
  }

  return null;
}

// --- MCP Handlers ---

server.setRequestHandler(ListToolsRequestSchema, async () => {
  const dynamic = loader.getTools().map(t => ({
    name: t.name,
    description: t.description,
    inputSchema: t.inputSchema
  }));
  return { tools: [...staticTools, ...dynamic] };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (!args) {
    throw new Error(`Arguments are required for tool: ${name}`);
  }

  const result = handleTool(name, args as Record<string, unknown>);

  if (result) {
    if ('error' in result) {
      return { isError: true, content: [{ type: 'text', text: result.error }] };
    }
    return { content: [{ type: 'text', text: result.text }] };
  }

  // Fall through to dynamic tools
  const dynTool = loader.getTool(name);
  if (dynTool) {
    try {
      const dynResult = await dynTool.execute(args as Record<string, unknown>);
      return { content: [{ type: 'text', text: dynResult }] };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'unknown';
      return {
        isError: true,
        content: [{ type: 'text', text: `Execution error in dynamic tool '${name}': ${message}` }]
      };
    }
  }

  throw new Error(`Tool not found: ${name}`);
});

const transport = new StdioServerTransport();
server.connect(transport).catch(console.error);
