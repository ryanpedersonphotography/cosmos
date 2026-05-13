# shell-system handoff

**Branch:** `claude/ultra-plan-mode-YIEls`
**HEAD:** `98f82d9` (pushed to `origin`)
**Last updated:** 2026-05-13

## Goal

A React component library for IDE-style application shells. Six composable primitives (`Shell` · `Panel` · `Toolbar` · `Splitter` · `SplitSurface` · `DockSurface`) plus higher-level seams (modes, persistence, tool catalog) plus three example apps. Architectural invariants — no UI-lib runtime deps; theme via CSS custom properties only; no theme provider; no CSS-in-JS — are mechanically enforced by `tests/invariants.test.ts` + `tests/architecture-invariants.test.ts`.

## Current state — gates

| | |
|---|---|
| Library typecheck | clean (`pnpm typecheck`) |
| Library unit tests | 197 / 197 passing (`pnpm test --run`) |
| Library build (tsup) | ESM 45.33 KB · CJS 48.39 KB · `.d.ts` 47.34 KB |
| `examples/ide-demo` build + Playwright | clean · 13/13 smoke (~13s) |
| `examples/story-workspace` build + Playwright | clean · 4/4 smoke (~9s) |
| `examples/db-explorer` build + Playwright | clean · 5/5 smoke (~9s) |
| Sonnet POC grades (pass-11) | story-workspace **GOOD** (9/8/8/5/7) · db-explorer **GOOD** (7/8/8/5/7) |

## What shipped this session (after `91ccf06`)

| Commit | Phase / batch |
|---|---|
| `e25be56` | Style Dictionary SSOT + HSL channel migration (Phases 1–2 of theming overhaul) |
| `aec3ba6` | Multi-axis theming — Style × Theme × Mode (Phase 3) |
| `d46f25e` | Spacing scale → `--shell-space-{0..96}` (Phase 4) |
| `e1c7206` | Slot composition + `asChild` on interactive primitives (Phases 5–6) |
| `07571e4` | ide-demo theme/style/mode toggles + README + Playwright smoke (Phase 7) |
| `8f4b1cd` | Tool catalog: registry, `ToolHost`, `AddToolMenu`, saved configs + ARCHITECTURE.md |
| `81f0702` | Sonnet pass-10 fixes + two POCs (story-workspace, db-explorer) |
| `98f82d9` | POC grader follow-ups + per-POC Playwright smoke suites |

## What the codebase looks like now

```
shell-system/
├── src/
│   ├── shell/          Shell + useShell + useMode
│   ├── panel/          Panel + Panel.Header + Panel.Body + PanelAction
│   ├── toolbar/        Toolbar + Item + Spacer + Divider + Label
│   ├── splitter/       Splitter + Splitter.Handle (re-exports useSplitter)
│   ├── split-surface/  SplitSurface + Pane + react-resizable-panels passthroughs
│   ├── dock-surface/   DockSurface + DockTool + dockview-react passthroughs
│   ├── tool-catalog/   createToolRegistry, composeRegistries, ToolHost,
│   │                   AddToolMenu, useSavedToolConfigurations, defineTool,
│   │                   defineConfiguration
│   ├── persistence/    useLocalStorageLayout
│   ├── types/          SerializedShellLayout, SerializedDockLayout, ModeConfig
│   ├── tokens/         tokens.css, light.css, themes/, styles/, dockview-theme.css
│   └── internal/       cx, slot, use-splitter (NOT exported)
├── tokens/             Style Dictionary JSON sources
├── tests/              23 vitest files, 197 tests
├── examples/
│   ├── ide-demo/       Original demo: 4 modes, full chrome, e2e
│   ├── story-workspace/ POC #1: 4 modes, brainstorm-attach, e2e
│   └── db-explorer/    POC #2: 3 modes, multi-catalog, e2e
├── ARCHITECTURE.md     Comprehensive integration guide (Sonnet-graded reference)
├── README.md           Public docs
└── handoff.md          This file
```

## Public API surface (`src/index.ts`)

- **Primitives**: `Shell`, `Panel`, `PanelAction`, `Toolbar`, `Splitter`, `SplitterHandle`, `SplitSurface`, `DockSurface`
- **Hooks**: `useShell`, `useMode`, `useSplitter`, `useLocalStorageLayout`, `useSavedToolConfigurations`
- **Tool catalog**: `createToolRegistry`, `composeRegistries`, `defineTool`, `defineConfiguration`, `ToolHost`, `AddToolMenu`
- **SplitSurface passthroughs**: `useDefaultLayout`, `useGroupRef`, `useGroupCallbackRef`, `usePanelRef`, `usePanelCallbackRef`, `isCoarsePointer`
- **CSS entry points**: `shell-system/tokens.css`, `light.css`, `styles.css`, `dockview-theme.css`, `themes/ocean.css`, `themes/ocean-light.css`, `styles/manhattan.css`

## What's open (suggested for next session)

### Tier 1 — quick wins
1. **Real codex pass 11.** Sonnet stand-in graded the POCs **GOOD** but a real codex run on your local machine would catch the categories codex is best at (races, type holes, dead code, dependency-injection mistakes). Branch tip is `98f82d9`.
2. **Tier-2 Playwright** per `examples/ide-demo/e2e/ROADMAP.md`: controlled-prop verification (drag a Splitter → `onPositionChange` fires → DOM matches), mode lifecycle ordering, persistence corruption recovery, accessibility. ~10–15 tests.
3. **Tier-3 visual regression** via `expect(page).toHaveScreenshot()` once the API is stable.

### Tier 2 — POC enhancements (from grader pass-11 LOW + open suggestions)
- **story-workspace**: add an "add story" path so the per-story DockSurface pattern is verifiable beyond the three seeded entries; consider a stale-callback test to lock in the `useMemo` fix.
- **db-explorer**: implement async query wiring per the README's "Swapping the mock for a real backend" section — would prove the docs work; could add a `mock-db-async.ts` adjacent to `mock-db.ts` and let consumers pick the variant via env.

### Tier 3 — library v0.1 → v0.2 work
- **Typed-keyed `DockTool` registry** (`Record<keyof Map, DockTool<Map[…]>>`) — deferred since pass-8. The current `Record<string, DockTool<any>>` erasure works but the warn is the safety net. A typed registry would catch `toolId` mismatches at compile time. Plan: discriminated-union `Map` interface, `createToolRegistry<Map>(catalog)` typed factory.
- **Light-as-default** — invert the current dark-baseline / `.shell-light`-class so light is `:root`, dark moves to `.shell-dark`. Breaking change; would need a CHANGELOG note + demo migration.
- **OKLCH migration** — currently HSL; OKLCH is perceptually uniform and what newer design systems converged on. Browser support is good (Chrome 111+, Safari 15.4+, Firefox 113+) but slightly less universal than HSL.
- **Drop `--shell-pad-*` aliases** from `tokens.css` (kept for one release; v0.2 should remove them in favor of the `--shell-space-N` scale).
- **Lazy-load `Component`** in `ToolDescriptor` — accept `React.LazyExoticComponent` (currently a runtime-works-but-untyped path).

### Tier 4 — release polish
- **CHANGELOG.md** — there isn't one yet. v0.1 entry should call out: HSL-channel breaking change for hex overrides, `--shell-pad-*` aliasing transition, `defineTool` / `defineConfiguration` ergonomic shift, light-theme arrival.
- **CI** — `.github/workflows/` is empty (or absent). A simple matrix: `pnpm typecheck && pnpm test --run && pnpm build`, plus the three Playwright suites.
- **Bundle size budget** — currently no enforcement. Could add a `size-limit` config or just a CI assertion against `dist/index.js` byte count.
- **`package.json` metadata** — `license: UNLICENSED`, `private: true` would need to flip if you publish. `repository`, `homepage`, `bugs` fields are missing.

## Resume prompt (paste after `/clear`)

> Read `/home/user/shell-system/handoff.md` and survey current state. Tell me what to prioritize.
>
> Background: shell-system is a React component library for IDE-style shells. Branch `claude/ultra-plan-mode-YIEls` is at `98f82d9`, pushed. 197 unit tests passing, 22 Playwright smoke tests across three example apps. Latest grader pass (Sonnet pass-11) returned **GOOD** for both POCs.
>
> Don't propose new architecture unless I ask — this is in handoff state, not active development. Tier-3 work in `handoff.md` is the natural next pass; Tier-1 #1 (real codex pass) needs a local environment.

## Useful commands

```sh
pnpm typecheck                              # lib strict-TS
pnpm test --run                             # 197 vitest unit tests
pnpm build                                  # dual ESM + CJS + .d.ts via tsup
pnpm --filter ide-demo dev                  # demo @ :5183
pnpm --filter ide-demo e2e                  # 13 Playwright smoke tests
pnpm --filter story-workspace dev           # POC #1 @ :5184
pnpm --filter story-workspace e2e           # 4 Playwright smoke tests
pnpm --filter db-explorer dev               # POC #2 @ :5185
pnpm --filter db-explorer e2e               # 5 Playwright smoke tests
```

## Files an agent should read first

| File | Why |
|---|---|
| `ARCHITECTURE.md` | Canonical integration guide — reads as a contract |
| `README.md` | Public surface + invariants + verification |
| `src/index.ts` | Authoritative export list |
| `tests/invariants.test.ts` + `tests/architecture-invariants.test.ts` | What's mechanically locked in (CSS tokens, primitive isolation, dep closure, public/private boundary) |
| `examples/ide-demo/src/App.tsx` | Reference integration |
| `examples/ide-demo/e2e/ROADMAP.md` | Playwright tier roadmap (Tier 2 & 3 unimplemented) |
| `/root/.claude/plans/are-you-able-to-misty-petal.md` | Theming-overhaul plan (shipped — for context only) |

## Known caveats

- **No real codex tooling in this sandbox.** `codex-companion.mjs` lives on your `~/Cosmos/` machine, not here. Sonnet has been the adversarial reviewer for the last several passes; the verdict pattern is calibrated but it is not codex.
- **Bundle size warning** on `examples/*/dist/assets/index-*.js` (~550 KB minified, ~145 KB gzipped). Mostly dockview + react-dom; not a library concern. The `chunkSizeWarningLimit` could be raised in each example's `vite.config.ts` to silence.
- **No tag, no PR.** Branch is pushed but not opened for review. The user has historically reviewed branches manually rather than via PR.
- **`localStorage` keys in use** by the example apps:
  - `ide-demo.layout`
  - `story-workspace.layout`, `story-workspace.draft.<storyId>`
  - `db-explorer.layout`
  - `shell-system.tool-config.<toolId>` (saved tool configurations — used by the `useSavedToolConfigurations` hook in any consumer)
