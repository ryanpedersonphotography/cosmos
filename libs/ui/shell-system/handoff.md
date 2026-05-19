**Status:** `examples/showcase/` shipped to master at commit `89cdb33`. Doc staleness sweep in progress (this handoff is the last artifact of that sweep). No outstanding work scoped — the next move is whatever the user wants.
**Last updated:** 2026-05-19

## Goal

Document the current shipped state of the repo for a fresh-context agent so they can read this file cold and pick up the work in flight (whatever the user assigns).

## Where things stand

### Shipped this session

| Artifact | Commit | Description |
|---|---|---|
| `examples/showcase/` (initial) | `597b33a` | Single bells-and-whistles view exercising every primitive cohesively. 16 small files, App.tsx ~160 LOC, every tool prop is a typed `params` seam. 8 Playwright specs. |
| `examples/showcase/` (gap-fill) | `89cdb33` | Filled primitive-coverage gaps from harness audit: `replaceDockPanel`, `Panel.ContextMenu`, `useVersionedStorage` (v1→v2), all 3 `Reveal` mount policies, `CommandContributor` declarative variant, `useMode` + Shell modes. E2e grew to 13 specs. |
| Doc staleness sweep | (this commit) | Status headers updated on all shipped roadmaps; `docs/roadmap-showcase.md` marked SUPERSEDED; `docs/demo-issues-for-rebuild.md` marked FULFILLED; README + ARCHITECTURE add `examples/showcase/` as the third reference workspace; `architecture-invariants.test.ts` extended to assert showcase/App.tsx exists. |

### Repo state

- `master` HEAD: bumping with the doc-sweep commit
- Working tree: clean apart from this handoff + the doc edits in this round
- `pnpm ready` last green at `89cdb33`: 562 vitest + 86 e2e-app + 7 starter-workspace + 13 showcase
- No outstanding `phase/*` branches awaiting merge
- No active `/orchestrate-roadmap` runs

### Where each artifact lives

| Workspace | Path | Role | Port |
|---|---|---|---|
| `starter-workspace` | `examples/starter-workspace/` | Canonical minimal-consumer scaffold | 5186 |
| `showcase` | `examples/showcase/` | Polished bells-and-whistles consumer reference | 5187 |
| `e2e-app` | `tests/e2e-app/` | Route-per-scenario Playwright test harness | 5174 |

The three deleted demos (`ide-demo`, `story-workspace`, `db-explorer`) are gone — their valuable patterns are preserved in `tests/e2e-app/src/routes/` and now in `examples/showcase/` itself.

### `shell-system-expert` plugin

Lives outside this repo at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/` (Claude Code plugin, v5). Provides the queryable expert that drives shell-system work without re-deriving design invariants every session. Installed via `/plugin marketplace add` + `/plugin install`; iterate via `/reload-plugins`. Sub-agents dispatched via the Task tool fall back to reading the bundled static skill files (per Claude Code issues #13605, #23374). Empirical validation passed in this session — the plugin's MCP tools (`get_primitive`, `find_recipe`, `verify_primitive_contract`) drove the showcase build and the audit Explore agent surfaced real gaps.

## Resume instructions

A fresh session picking up has nothing pending. The relevant context:

1. **Read this handoff first** to load current state.
2. **Open the showcase to see it live:** `cd /Users/ryanpederson/Cosmos/shell-system && pnpm --filter showcase dev` → http://localhost:5187/.
3. **Verify the repo is green:** `pnpm ready` from repo root.
4. **Wait for the user's next ask.** Likely candidates:
   - Optional follow-up: skill citation refresh — add showcase-route references to the plugin's `references/composition-recipes.md` and `SKILL.md`. Small phase (~30 min).
   - Optional follow-up: isolation views — if the user wants per-primitive deep-dive routes added alongside the bells-and-whistles view, each is its own small phase.
   - Anything else.

## Decisions awaiting user

1. **`handoff.prior-session.md`** still sits at repo root (from before this session, dated 2026-05-13). It's a parallel sibling of this handoff which violates the "one canonical handoff per scope" rule. Default recommendation: delete it (its state is fully captured in git history and superseded by RUN-COMPLETE archives under `.claude/orchestrate-roadmap/*-run-archive/`). Alternative: rename to `archive/handoff-2026-05-13-pre-showcase.md` if the user wants it as a named historical reference.

## Friction / lessons

- **`useDialog()` returns a new object each render.** Putting `dialog` in a `useEffect` dependency list creates an infinite re-register loop. Use a `dialogRef` and put only stable identities in deps. Hit this during the command palette build.
- **`createCommandRegistry()`'s `register` IS stable** (per the JSDoc + source — wrapped in `useCallback`). Safe to put in deps; only re-fires when the registry itself changes (which it doesn't post-mount).
- **`ModeConfig` has no `id` or `label` fields.** Mode id is the record key; the body is `{ layout?, actions?, onEnter?, onExit? }`. Don't infer Mode fields from looking at how `useMode()` returns the active id alongside the config.
- **`pnpm docs` from the shell does NOT re-run the docs script automatically.** Run `node scripts/build-docs.mjs` directly to regenerate `docs/feature-map.md` + `docs/public-api.md` when a new consumer references new modules. The `architecture-invariants.test.ts` freshness check catches this loudly.
- **Showcase e2e uses role + name queries, not `data-testid`.** Honors the punch-list rule "harnesses are for Playwright, demos are for humans." Don't drift back to testids when extending.
- **`Panel.ContextMenu`'s registry lookup is by `toolId`**, not by what tool is actually rendering. The right-rail Panel can borrow the Inspector tool's `contextMenu` field even though the Inspector lives in the dock — declarative menu reuse, not weird.

## Status snapshot

```
master HEAD:                89cdb33 (showcase gap-fill) — will bump with this doc sweep
test suite:                 562 vitest + 86 e2e-app + 7 starter-workspace + 13 showcase (last green)
showcase workspace:         examples/showcase/ (port 5187; 16 small files; every primitive exercised)
starter workspace:          examples/starter-workspace/ (port 5186; 252 LOC; the canonical scaffold)
e2e test harness:           tests/e2e-app/ (port 5174; 86 specs)
shell-system-expert plugin: /Users/ryanpederson/Cosmos/shell-system-expert-plugin/ (v5; outside this repo)
deleted demos:              ide-demo, story-workspace, db-explorer — gone since e2e-harness-extraction run
docs sweep this round:      docs/demo-issues-for-rebuild.md → FULFILLED
                            docs/roadmap-showcase.md → SUPERSEDED
                            docs/roadmap-{e2e-harness,disclosure,ide-behaviors,interaction-primitives}.md → SHIPPED headers added
                            README.md + ARCHITECTURE.md → showcase added as 3rd reference
                            tests/architecture-invariants.test.ts → §9 reference list extended
prior-session handoff:      handoff.prior-session.md (decision pending — see "Decisions awaiting user")
this handoff lives at:      repo-root /Users/ryanpederson/Cosmos/shell-system/handoff.md
```

## Resume prompt (paste after /clear)

```
Read /Users/ryanpederson/Cosmos/shell-system/handoff.md to load current state. Nothing is pending — the repo is fully green at commit 89cdb33 (plus the doc sweep on master HEAD). Wait for the user's next ask.
```
