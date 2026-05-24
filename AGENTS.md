# AGENTS.md — Cosmos NX monorepo

**Status:** Phases 0–6 completed. Storybook platform baseline deployed with legacy quarantine.
**Last updated:** 2026-05-24

> Structural enforcement lives in `eslint.config.js` (`@nx/enforce-module-boundaries`). This file and the linter MUST stay in sync; the linter is authoritative.

## Agent operating rules

- Prefer small, reviewable changes.
- Before editing, inspect the relevant project config, exports, stories, and tests.
- Do not introduce new dependencies without explaining the failing case.
- After changing code, run the narrowest relevant command first, then `pnpm ready` when appropriate.
- Keep public APIs represented in Storybook.
- When uncertain, follow `eslint.config.js`, `project.json`, and existing neighboring code over this document.
- When docs and config diverge, config is authoritative. This document is guidance; the linter, lockfile, and project.json are enforcement.

## Commands

```sh
pnpm ready                                  # Green-gate: lint + test + build (all projects)
pnpm nx serve world-builder-edition          # Dev server
pnpm nx run <project>:<target>               # Run any target
pnpm nx graph                                # Visualize project graph
pnpm nx storybook storybook-host             # Launch Storybook at http://localhost:6006
pnpm nx build-storybook storybook-host       # Static build
pnpm nx test-storybook storybook-host        # Run Storybook Vitest (play functions)
pnpm verify-storybook-ai-contract            # Manifest quality gate
pnpm nx g @nx/react:library <name>           # Scaffold a new lib (always use generators)
pnpm tokens                                         # Regen CSS tokens after editing tokens/*.json
```

## Foundation decisions

| # | Decision | Resolution |
|---|----------|------------|
| 1 | Monorepo scope | Cosmos-wide: World Builder Edition, future editions, shared libs, future API. Sibling repos (cosmos-creator, cosmos-figma-design-system, my-ladle) remain external. |
| 2 | shell-system | Imported via `nx import` at `libs/ui/shell-system/` (full repo with git history from `/Users/ryanpederson/Cosmos/shell-system/`). Upstream sync: re-run `nx import`. |
| 3 | Build tool | Vite. `@nx/react:app --bundler=vite`. No webpack, rsbuild, or turbopack. |
| 4 | Tool state | `useVersionedStorage` keyed `cosmos.tool.<toolId>.<panelInstanceId>`. Two instances of the same tool MUST have isolated state. |
| 5 | Tags | Two axes (type + scope) enforced by `@nx/enforce-module-boundaries`. See below. |
| 6 | NX Cloud | Opted in via `nxCloudId` + `nxCloudAccessToken` in `nx.json`. Dashboard: [https://nx.app](https://nx.app). Repo: `ryanpedersonphotography/cosmos` (private). |

## Tag taxonomy and module boundaries

Maps 1:1 to `eslint.config.js` `depConstraints`. Update both together.

**Type** (exactly one per project):

| Tag | Location | Can depend on |
|-----|----------|---------------|
| `type:app` | `apps/` | feature, tool, ui, util |
| `type:tool` | `libs/tool/<name>/` | ui, domain, util, data-access |
| `type:ui` | `libs/ui/<name>/` | ui, util |
| `type:util` | `libs/util/<name>/` | util |
| `type:feature` | `libs/feature/<name>/` (deferred) | tool, ui, data-access, domain, util |
| `type:data-access` | `libs/data-access/<name>/` (deferred) | data-access, domain, util |
| `type:domain` | `libs/domain/<name>/` (deferred) | domain, util |

**Scope** (exactly one per project): `scope:shared` (multi-consumer) or `scope:<name>` (e.g. `scope:node-map`, `scope:beat-board`, `scope:storybook`).

## Project structure

```
cosmos/
├── apps/
│   ├── world-builder-edition/      type:app, scope:world-builder
│   └── storybook-host/             type:app, scope:storybook
├── libs/
│   ├── ui/
│   │   ├── shell-system/            type:ui, scope:shared (IDE-shell primitives)
│   │   ├── card/                    type:ui, scope:shared
│   │   ├── drop-slot/               type:ui, scope:shared (drag-and-drop)
│   │   ├── kanban-board/            type:ui, scope:shared
│   │   └── tree-view/               type:ui, scope:shared
│   └── tool/
│       ├── notes-scratchpad/        type:tool, scope:notes-scratchpad
│       ├── node-map/                type:tool, scope:node-map (React Flow)
│       ├── markdown-preview/        type:tool, scope:markdown-preview
│       ├── beat-board/              type:tool, scope:beat-board
│       ├── command-console/         type:tool, scope:command-console
│       └── prose-editor/            type:tool, scope:prose-editor (Tiptap)
├── tools/
│   └── mcp-orchestrator/            @cosmos/mcp-orchestrator
```

Shell-system also contains internal projects (`examples/starter-workspace`, `examples/showcase`, `tests/e2e-app`) tagged `npm:private` — development fixtures, not workspace projects.

## Package aliases

`tsconfig.base.json` paths — use these import specifiers:

| Alias | Source |
|-------|--------|
| `@cosmos/shell-system` | `libs/ui/shell-system/src/index.ts` |
| `@cosmos/shell-system/*` | `libs/ui/shell-system/src/*` |
| `@cosmos/card` | `libs/ui/card/src/index.ts` |
| `@cosmos/drop-slot` | `libs/ui/drop-slot/src/index.ts` |
| `@cosmos/kanban-board` | `libs/ui/kanban-board/src/index.ts` |
| `@cosmos/tree-view` | `libs/ui/tree-view/src/index.ts` |
| `@cosmos/tool-notes-scratchpad` | `libs/tool/notes-scratchpad/src/index.ts` |
| `@cosmos/tool-node-map` | `libs/tool/node-map/src/index.ts` |
| `@cosmos/tool-markdown-preview` | `libs/tool/markdown-preview/src/index.ts` |
| `@cosmos/tool-beat-board` | `libs/tool/beat-board/src/index.ts` |
| `@cosmos/tool-command-console` | `libs/tool/command-console/src/index.ts` |
| `@cosmos/tool-prose-editor` | `libs/tool/prose-editor/src/index.ts` |

## Tool registry (World Builder Edition)

Registered in `apps/world-builder-edition/src/app/tools.ts`. All export a `ToolDescriptor` from their index barrel. New tools must be added here after scaffolding.

| Tool | Import |
|------|--------|
| Notes Scratchpad | `@cosmos/tool-notes-scratchpad` |
| Node Map | `@cosmos/tool-node-map` |
| Markdown Preview | `@cosmos/tool-markdown-preview` |
| Beat Board | `@cosmos/tool-beat-board` |
| Command Console | `@cosmos/tool-command-console` |
| Prose Editor | `@cosmos/tool-prose-editor` |

## Where new code goes

| Need | Location | Tags |
|------|----------|------|
| Dockable tool | `libs/tool/<name>/` | `type:tool`, `scope:<name>` |
| Shared UI primitive | `libs/ui/<name>/` | `type:ui`, `scope:shared` |
| Component stories | `apps/storybook-host/` | — |
| App-level wiring | `apps/<edition>/src/app/` | — |
| Workspace script | `tools/<name>/` | — |

## Forbidden patterns

| Don't | Instead |
|-------|---------|
| Import UI libs (Radix, MUI, Mantine, Ariakit, react-aria) | Use shell-system primitives |
| Use Ladle or React Cosmos | Use Storybook 10 at `apps/storybook-host/` |
| Hand-edit `libs/ui/shell-system/src/tokens/**` | Edit `tokens/*.json`, run `build-tokens.mjs` |
| Import between `type:tool` libs | Lift shared logic to a `type:feature` lib. Tools can still import `type:ui`, `type:util`, `type:domain`, and `type:data-access` per the tag table above. |
| Add libraries preemptively (Zustand, Jotai, lodash, etc.) | Wait for a concrete failing-without-it case |
| Hand-create NX projects | Use `pnpm nx g @nx/<plugin>:<generator>` |
| Use hex/rgb/hsl color literals in components | Use `--shell-*` CSS variables |
| Use `@ts-ignore` / `eslint-disable` without a reason | Add a comment naming why |

## Style Dictionary tokens

Three orthogonal axes: **Theme** (color identity) x **Mode** (light/dark) x **Style** (density/sharpness).

- **Source:** `libs/ui/shell-system/tokens/{foundation,color-aliases}.json`, `themes/*.json`, `styles/*.json`
- **Output:** `libs/ui/shell-system/src/tokens/{themes,styles}/*.css` (generated — never hand-edit)
- **Build:** `node libs/ui/shell-system/scripts/build-tokens.mjs`
- App CSS consumes `--shell-*` variables. No separate app-level token system.

## Key versions

Pinned in `package.json`. Do not assume APIs from other versions. These versions are informational — `package.json` and the lockfile are authoritative.

| Dependency | Version |
|------------|---------|
| React | ^19.0.0 (automatic JSX runtime) |
| Nx | 22.7.2 |
| Vite | ^6.0.0 |
| Vitest | ^4.1.7 |
| TypeScript | ~5.9.2 |
| ESLint | ^9.0.0 (flat config) |
| Storybook | 10.4.1 |
| Playwright | ^1.60.0 |
| dockview-react | ^6.3.0 |
| @xyflow/react | ^12.10.2 |
| @tiptap/react | ^3.23.5 |

## Component change checklist

For public UI/tool changes:
1. Update component code.
2. Update exports/barrels if needed.
3. Add/update Storybook story with `parameters.docs.description` and `'!autodocs'` tag.
4. Add/update MDX docs page (`ComponentName.mdx`) with problem statement, usage example, related components.
5. Add JSDoc `@summary` for public API.
6. Add play tests for interaction/focus behavior.
7. Run `pnpm nx build-storybook storybook-host`, `pnpm nx test-storybook storybook-host`, `pnpm verify-storybook-ai-contract`.

## Storybook contract

One canonical Storybook at `apps/storybook-host/`. Globals-based theming (appContext, theme, mode, style). Existing components quarantined under `Legacy/` sidebar — visible but excluded from manifests, tests, and autodocs. New components go under `Primitives vNext/`, `Tools vNext/`, or `Compositions vNext/`.

Storybook addons: addon-docs, addon-a11y, addon-vitest, addon-mcp, @chromatic-com/storybook, msw-storybook-addon. The `.storybook/**` directory is exempt from `@nx/enforce-module-boundaries` (configured in `eslint.config.js`).

When changing any public UI component, shell-system primitive, or tool component:

1. Update or create the corresponding `.stories.tsx`.
2. Add `parameters.docs.description.story` explaining *why* the variant exists.
3. Add JSDoc with `@summary` above the component export and every public prop.
4. Keep story code simple and copy-pasteable — no opaque demo wrappers.
5. Use the sidebar hierarchy: `Primitives vNext/...`, `Tools vNext/...`, `Legacy/...`.
6. Use tags: `stable`, `candidate`, `legacy`, `ai-generated`, `!manifest`, `!test`.
7. Add `parameters.cosmos.status` metadata (`legacy`, `candidate`, `stable`, `deprecated`).
8. Add play functions for interactive behavior using `storybook/test` utilities.
9. Add `subcomponents` metadata for compound components.
10. Run and pass: `pnpm nx build-storybook storybook-host`, `pnpm nx test-storybook storybook-host`, `pnpm verify-storybook-ai-contract`.

### Storybook Definition of Done (vNext only)

- Component has a story
- Component has an MDX docs page (`ComponentName.mdx`) with: problem statement, usage example, current usage, related components. Title pattern: `Primitives vNext/Shell System/<Name>/Docs`
- Story meta includes `'!autodocs'` tag (the MDX page is the canonical doc; autodocs would create a duplicate)
- Public props have JSDoc with `@summary`
- Stories explain why/when to use the pattern
- Args/argTypes exist for meaningful controls
- Interactive behavior has play-function coverage
- A11y-relevant behavior has keyboard/focus assertions in play functions
- Story tagged `stable` or `candidate`
- `ai-generated` tag removed before merge
- Build, tests, and manifest verification pass

### vNext story spec

See `docs/vnext-storybook-contract.md` for the full spec: required stories per component family, fixture pattern, composition stories, shell vs tool distinction, and the vNext readiness checklist.

### Legacy components

- Tagged `legacy`, `!manifest`, `!test`, `!autodocs`
- `parameters.cosmos.status = 'legacy'` with optional `replacement` field
- Do not invest in JSDoc, MDX docs, play functions, or args for legacy APIs

### MCP workflow

Before modifying a component: query Storybook MCP for existing docs/stories. After changes: run Storybook MCP story tests. Do not create component APIs not represented in Storybook docs/manifests.

## Deferred scope

Not covered by Phases 0–6. Plugins/skill cards partially staged where noted:

- Multi-user collaboration, auth, production hosting
- Multi-edition lib mixes (Book Creator Edition)
- Real-time sync / CRDT
- Module federation (`@nx/module-federation` installed)
- Backend API (`@nx/nest` + `@nx/node` installed, skill card ready)
- Database (`PostgresSpecialist` skill card + `postgres-ref.md` ready)
- Next.js (`@nx/next` installed, `nextjs-ref.md` ready)
- Docker (`@nx/docker` plugin active)
- Vault-sync (skill card exists, no project yet)
