# AGENTS.md — Cosmos NX monorepo operating contract

**Status:** Pre-staged by Phase 0 of the cosmos execution plan. Auto-copied here by the `orchestrate-cosmos` overnight harness on the very first run.
**Last updated:** 2026-05-20

> Read this file at the start of every Claude Code session that touches this workspace. It is the prose contract — the structural enforcement lives in `eslint.config.js` (`@nx/enforce-module-boundaries`). The two MUST stay in sync; the linter is authoritative.

## Six foundation decisions (resolved)

### Decision 1 — Monorepo scope

**Cosmos-wide.** This monorepo (`cosmos/`) is the home for all Cosmos projects: World Builder Edition, Book Creator Edition (future), shared lib lego, and the API backend (future). Sibling projects in `/Users/ryanpederson/Cosmos/` (cosmos-creator, cosmos-figma-design-system, my-ladle) run their own stacks and remain external.

### Decision 2 — shell-system relationship

**Vendored workspace package.** `shell-system` (the React 19 IDE-shell primitive library) lives at `libs/ui/shell-system/` as a copy of `/Users/ryanpederson/Cosmos/shell-system/src/`. Iteration happens inside cosmos; the original repo at `/Users/ryanpederson/Cosmos/shell-system/` is the source of truth for the lib's identity but is no longer the editing surface for cosmos work. If shell-system changes meaningfully outside cosmos, re-port via a refresh script (write one when needed).

### Decision 3 — Frontend build tool

**Vite.** All React apps use the `@nx/react:app` generator with `--bundler=vite`. No webpack, no rsbuild, no turbopack.

### Decision 4 — Tool persistence strategy

**`useVersionedStorage` per panel instance.** All tool libraries (in `libs/tool/<name>/`) that retain state across reloads use shell-system's `useVersionedStorage` primitive with the keying convention:

```
cosmos.tool.<toolId>.<panelInstanceId>
```

The `panelInstanceId` is injected by the tool's descriptor from the dock context (`panel.id`). The `toolId` is the descriptor's `id`. Two simultaneous instances of the same tool MUST have isolated state — this is verified by the per-phase smoke tests.

### Decision 5 — Tag taxonomy

Two axes, enforced via `@nx/enforce-module-boundaries`:

**Axis 1 — Type** (every project MUST carry exactly one):
- `type:app` — Vite-served React app (in `apps/`)
- `type:tool` — Single-tool workspace lib (in `libs/tool/<name>/`), exports a `ToolDescriptor`
- `type:ui` — UI primitive library, no business logic (shell-system + future shared UI libs)
- `type:util` — Pure helper functions, no React, no domain knowledge
- `type:feature` — Coordinated multi-tool view (DEFERRED until Phase 9+ — not used in Phases 0-6)
- `type:data-access` — Adapters + schema (DEFERRED — not used in Phases 0-6)
- `type:domain` — Pure business logic (DEFERRED — not used in Phases 0-6)

**Axis 2 — Scope** (every project MUST carry exactly one):
- `scope:shared` — Used by 2+ consumers (e.g., shell-system)
- `scope:<entity-or-tool-name>` — Single-purpose, e.g., `scope:node-map`, `scope:notes-scratchpad`, `scope:world-builder`

### Decision 6 — NX Cloud opt-in

**Opt out.** No remote caching, no NX Cloud account. Fully local. Pinned via `--nxCloud=skip` on workspace creation.

## Module boundary rules

These map 1:1 to `eslint.config.js`'s `@nx/enforce-module-boundaries` `depConstraints`. Update both together.

| Source (`sourceTag`) | Can import (`onlyDependOnLibsWithTags`) | Cannot import (implied) |
|---|---|---|
| `type:app` | `type:feature`, `type:tool`, `type:ui`, `type:util` | `type:domain`, `type:data-access` directly |
| `type:feature` | `type:tool`, `type:ui`, `type:data-access`, `type:domain`, `type:util` | Other `feature` libs |
| `type:tool` | `type:ui`, `type:domain`, `type:util`, `type:data-access` | Other `tool` libs, `feature` libs, app code |
| `type:ui` | `type:ui`, `type:util` | All else |
| `type:data-access` | `type:data-access`, `type:domain`, `type:util` | UI, features, tools |
| `type:domain` | `type:domain`, `type:util` | All else |
| `type:util` | `type:util` | All else |

## Directory convention

```
cosmos/
├── apps/
│   └── world-builder-edition/      ← type:app, scope:world-builder
├── libs/
│   ├── ui/
│   │   └── shell-system/            ← type:ui, scope:shared
│   └── tool/
│       ├── notes-scratchpad/        ← type:tool, scope:notes-scratchpad
│       ├── node-map/                ← type:tool, scope:node-map
│       └── markdown-preview/        ← type:tool, scope:markdown-preview (Phase 6)
└── tools/                           ← workspace scripts (NX convention)
```

Future libs (`type:feature`, `type:data-access`, `type:domain`) follow the same pattern: `libs/<type-bare>/<name>/`.

## Where new code goes

| Need | Goes in | Tags |
|---|---|---|
| New dockable tool | `libs/tool/<name>/` | `type:tool`, `scope:<name>` |
| Shared UI helper | `libs/ui/<name>/` | `type:ui`, `scope:shared` |
| App-level wiring | `apps/<edition>/src/app/` | — |
| Workspace script | `tools/<name>/` | `type:util`, `scope:shared` |
| Coordinated multi-tool view | `libs/feature/<name>/` (FUTURE — Phase 9+) | `type:feature`, `scope:<name>` |
| Entity schema | `libs/data-access/schema/` (FUTURE — Phase 7+) | `type:data-access`, `scope:shared` |
| Adapter | `libs/data-access/adapter-<name>/` (FUTURE — Phase 8+) | `type:data-access`, `scope:shared` |

## Forbidden patterns

- **No UI library beyond what shell-system already pulls in.** No Radix, Headless UI, Ariakit, react-aria, MUI, Mantine, Ant Design. Shell-system's primitives are the building blocks.
- **No story-host workshop tools.** No Storybook, Ladle, React Cosmos. Demonstrations live in route paths within the app, not in a separate workshop.
- **No hand-edits to `libs/ui/shell-system/src/tokens/**`.** Generated by `node libs/ui/shell-system/scripts/build-tokens.mjs` (Style Dictionary). If a new token is needed, edit `libs/ui/shell-system/tokens/*.json` and regenerate.
- **No cross-tool imports.** Two `type:tool` libs never import each other. If coordination is needed, lift to a `type:feature` lib (Phase 9+).
- **No libraries added before a concrete problem.** Tanstack Query, Zustand, Jotai, Redux-Toolkit, immer, lodash — all banned until a specific failing-without-them case appears. The fewer libraries, the fewer divergent patterns the AI can invent.
- **No hand-creation of NX projects.** Always use `npx nx g @nx/<type>:<gen>`. Hand-created projects bypass the tag system and the project graph.
- **No hex color literals in component styling.** Use `--shell-*` CSS variables. Hex/rgb/hsl in component code = linter error in future iterations.
- **No `@ts-ignore` or `eslint-disable` without a reason comment.** Each disable line MUST be paired with a comment naming why. ADR-0002's `<any>` at the registry boundary is the load-bearing exception and has its own justification.

## Style Dictionary token pipeline

Shell-system uses **Style Dictionary** for the design-token system. Three orthogonal axes:

- **Theme** — color identity (`shell-theme-default`, `shell-theme-ocean`)
- **Mode** — light/dark variant (`shell-mode-dark`, `shell-mode-light`)
- **Style** — component density/sharpness matrix (`shell-style-voyager` baseline + four variants)

Source JSON: `libs/ui/shell-system/tokens/{foundation,color-aliases}.json`, `themes/<name>.json`, `styles/<name>.json`. Generated CSS: `libs/ui/shell-system/src/tokens/{themes,styles}/*.css`. Build: `node libs/ui/shell-system/scripts/build-tokens.mjs`.

App-level CSS in `apps/<edition>/src/` consumes the same `--shell-*` variables. **One pipeline, many consumers** — there is no separate app-level token system, and Phase 0–6 does not introduce one.

## Reading order for the shell-system-expert skill

When working on shell-system primitives or composing them in app code, consult the skill bundle in this order:

1. **Before any work:** `primitive-cheatsheet.md` for the relevant module
2. **Before composing primitives:** `composition-recipes.md` (paste-ready snippets from shipped code)
3. **Before building a new tool lib:** `tool-as-lib.md` (the canonical contract for `libs/tool/<name>/` packaging)
4. **Before building a multi-tool view (FUTURE):** `composition-patterns.md`
5. **As needed:** `forbidden-patterns.md`, `conventions-a17-a18.md`

All files at: `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/skills/shell-system-expert/references/`.

## Operating rhythm

- **Every phase has a ship gate.** Defined in `docs/cosmos-monorepo-execution-plan.md` per phase. The orchestrator's Smoke-Tester runs the bash verification.
- **`pnpm ready` is the green-gate** for all phases. Currently expands to: `nx run-many -t lint,test,build`. After vault-sync wiring (Phase 6 polish): `… && nx run vault-sync:build`.
- **Friction notes are first-class artifacts.** `.claude/orchestrate-cosmos/friction-notes.md` accumulates surprises. Review at the start of any session.

## What this contract does NOT cover

Deferred to future-phase planning:
- Multi-user collaboration
- Authentication / authorization
- Production hosting
- Multi-edition lib mixes (Book Creator Edition)
- Real-time sync / CRDT
- Backend (Nest.js, SQLite, REST API) — see Appendix D of the execution plan

When any of these become real concerns, plan an extension to this AGENTS.md alongside the relevant phase.

## Phase 2 — MCP integration notes

The **NX MCP server** is registered as `nx-mcp` in `~/.claude/settings.json`. It provides project-graph queries, workspace structure inspection, and NX documentation lookup as MCP tools inside Claude Code sessions.

- **Package:** `nx-mcp` (npm, NOT `@nx/mcp` — the package is from the nrwl/nx-console repo, not the `@nx/` scope)
- **Installed via:** `pnpm add -Dw nx-mcp` (dev dependency at the workspace root)
- **Registration:** `~/.claude/settings.json` → `mcpServers.nx-mcp` → stdio transport, `npx -y nx-mcp /Users/ryanpederson/Cosmos/cosmos`
- **Verification requires a Claude Code restart.** The MCP server will not appear in `/mcp` until Claude Code is fully restarted (not just `/reload-plugins`). This is a morning manual step.
- **Complements, does not replace, `shell-system-expert`.** The NX MCP answers structural questions (project graph, tags, targets); the shell-system-expert MCP answers primitive-API and composition-recipe questions. They are independent servers with no overlap.
