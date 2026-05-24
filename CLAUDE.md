# CLAUDE.md — Cosmos NX monorepo (Claude-specific)

Read `AGENTS.md` first — it is the tool-agnostic operating contract for all AI agents.

## Source-of-truth order

When instructions conflict, follow this order:

1. Repository config: `eslint.config.js`, `nx.json`, `project.json`, `tsconfig.base.json`, `package.json`
2. `AGENTS.md`
3. This `CLAUDE.md`
4. MCP/tool output
5. Existing neighboring code patterns

## MCP integration

### NX MCP server

Registered as `nx-mcp` via the NX Claude Code plugin. Project-graph queries, workspace structure, docs, CI monitoring, Nx Cloud analytics, self-healing CI.

- **Package:** Built-in `nx mcp` command (Nx 22.7.2), plus `nx@nx-claude-plugins` skill plugin
- **Transport:** stdio, `npx nx mcp`
- **Nx Cloud:** Connected (`nxCloudId` in `nx.json`). Dashboard: [https://nx.app](https://nx.app)

### Cosmos MCP Orchestrator (CMAO)

Registered as `cosmos-orchestrator` in `.mcp.json`. Agent lifecycle, phase management, dynamic tool loading, semantic registry search.

- **Package:** `@cosmos/mcp-orchestrator` at `tools/mcp-orchestrator/`
- **Transport:** stdio, `node tools/mcp-orchestrator/dist/server.js`
- **16 tools:** registry/discovery (4), dynamic tool lifecycle (4), agent lifecycle (4), phase/gate management (4)
- **21 skill cards:** 12 generic dev-team + 9 technology-specific
- **13 doc topics**, **8 recipes**, **7 team composites**
- **FastMCP 3.x gateway:** `gateway.py` mounts orchestrator + nx-mcp. CLI: `cmao-cli.py`

Both servers complement each other: NX MCP answers structural questions (project graph, tags, targets); CMAO answers orchestration questions (skill cards, phase gates, agent teams, technology docs).

## MCP fallback

If an MCP server is unavailable, do not block indefinitely. Fall back to direct repo inspection, `pnpm nx ...` commands, and existing files. Record the MCP failure in the final response or friction notes when relevant.

## Shell-system-expert skill

When working on shell-system primitives or composing them in app code, consult the skill bundle:

1. `primitive-cheatsheet.md` — before any work
2. `composition-recipes.md` — before composing primitives
3. `tool-as-lib.md` — before building a new tool lib
4. `composition-patterns.md` — before building multi-tool views
5. `forbidden-patterns.md`, `conventions-a17-a18.md` — as needed

Local-only reference path (not in this repo):
`/Users/ryanpederson/Cosmos/shell-system-expert-plugin/skills/shell-system-expert/references/`

### Storybook MCP server

Registered as `storybook-mcp` in `.mcp.json`. Component docs, story previews, story-writing guidance. Only available when Storybook is running at `http://localhost:6006`.

- **Package:** `@storybook/addon-mcp` (v0.6.0)
- **Transport:** HTTP, `http://localhost:6006/mcp`
- **5 tools:** `list-all-documentation`, `get-documentation`, `get-documentation-for-story`, `get-storybook-story-instructions`, `preview-stories`
- **Toolsets:** dev + docs + test (all enabled for local development)

## Storybook platform

See `AGENTS.md` Storybook Contract section for the full contract. Key architecture:

- **One canonical Storybook** at `apps/storybook-host/` — all React/Vite, shared Style Dictionary tokens
- **Globals-based theming** via `CosmosStoryProvider` (at `.storybook/CosmosStoryProvider.tsx`): 4 independent toolbar axes — appContext, theme, mode, style
- **Token CSS vars:** use `--shell-bg-0-color` through `--shell-bg-4-color`, `--shell-fg-color`, `--shell-fg-muted` (NOT `--shell-bg`/`--shell-fg` which don't exist)
- **Style axis:** `shell-style-voyager`, `shell-style-nautilus`, `shell-style-meadow`, `shell-style-lantern`, `shell-style-observatory`
- **Addons:** addon-docs, addon-a11y, addon-vitest, addon-mcp, @chromatic-com/storybook, msw-storybook-addon
- **Vitest config:** `apps/storybook-host/vitest.storybook.config.ts` (named to avoid @nx/vitest plugin interference)
- **Manifest verification:** `scripts/verify-storybook-ai-contract.mjs`
- **ESLint:** `.storybook/**` exempt from `@nx/enforce-module-boundaries`

Claude-specific workflow:

- Query `storybook-mcp` tools before modifying any UI component — check existing docs/stories first
- Use `get-storybook-story-instructions` before writing new stories to follow the current SB10 patterns
- After story changes, use `preview-stories` to get preview URLs for visual verification
- Existing components are under `Legacy/` sidebar — do not invest in improving them
- New components go under `Primitives vNext/`, `Tools vNext/`, or `Compositions vNext/`

## vNext Shell Workflow Guardrail

When asked to build shell UI, do not jump directly to composition stories or app integration.

Classify the request first:

1. **Foundation** — tokens, types, infra
2. **Primitive architecture** — new component in `libs/ui/shell-system/src/`
3. **Primitive story coverage** — isolated vNext stories for existing primitives
4. **Composition story** — proves primitives work together (`Compositions vNext/`)
5. **App integration** — real app usage

Rules:

- Execute phases in order. Never skip to a later phase.
- Primitive behavior belongs in `libs/ui/shell-system/src/**`.
- Composition stories may only compose existing primitives that have isolated vNext stories.
- A composition story must not define new shell state architecture inline.
- If a requested composition reveals missing primitives, stop and propose those primitives first.
- Do not import real tool packages into shell primitive stories unless explicitly approved.
- Always consult shell-system-expert MCP (`get_primitive`, `verify_primitive_contract`, `find_recipe`) before writing shell stories or composing primitives.
- Do not hardcode theme classes (`shell-theme-*`, `shell-mode-*`, `shell-style-*`) on Shell in stories — CosmosStoryProvider handles theming via globals.
- Use `ShellRegionToggle` for region toggle buttons, not hand-rolled `<button>` elements.
- Do not implement until the plan separates: source-of-truth component changes, story-only changes, fixture changes, and app integration changes.

Required approval gates:

1. Audit existing primitives (use shell-system-expert `list_primitives` + `verify_primitive_contract`).
2. Identify missing primitives.
3. Propose smallest next step.
4. Wait for approval.
5. Implement only that step.

Use `/shell-plan` skill to enforce this workflow.

## Orchestrator state

- **State:** `.claude/orchestrate-cosmos/state.json` — Phases 0–1 and 3–6 completed; Phase 2 has a pending manual verification note (requires Claude Code restart to confirm NX MCP registration)
- **Friction notes:** `.claude/orchestrate-cosmos/friction-notes.md`
- **Smoke tests:** `.claude/orchestrate-cosmos/smoke-tests/`
- **Execution plan (local-only path):** `/Users/ryanpederson/Cosmos/shell-system/docs/cosmos-monorepo-execution-plan.md`

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates.
     Do not manually edit the contents between these markers unless
     intentionally overriding generated Nx guidance. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->
