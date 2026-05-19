# Roadmap — `examples/showcase` workspace + `shell-system-expert` skill

**Status:** SUPERSEDED. The original 5-phase, 14-route gallery plan in this file was reshaped during kickoff to a single polished "bells-and-whistles" view per user direction — "see all the primitives on display" in one screen rather than fourteen isolated routes. The showcase shipped at commits `597b33a` (initial single view) + `89cdb33` (primitive-coverage gap fill — adds `replaceDockPanel`, `Panel.ContextMenu`, `useVersionedStorage`, all 3 `Reveal` mount policies, `CommandContributor` declarative variant, `useMode` + Shell modes). The `shell-system-expert` skill component shipped separately as a Claude Code plugin at `/Users/ryanpederson/Cosmos/shell-system-expert-plugin/` (v5). Body retained for historical reference — the decomposition rationale, per-phase specs, and probe sets informed (but were not executed verbatim by) the actual build.
**Last updated:** 2026-05-19 (status header), 2026-05-18 (body)

**Run:** ONE run, 5 phases. Builds a polished consumer-facing demo workspace at `examples/showcase/` that exercises every shell-system primitive in idiomatic React composition, and a reference Skill at `~/.claude/skills/shell-system-expert/` that future AI sessions auto-load when working in this repo.
**Input punch-list:** [`docs/demo-issues-for-rebuild.md`](./demo-issues-for-rebuild.md) — captured at deletion of `examples/{ide-demo,story-workspace,db-explorer}`. Every constraint there must be honored.
**Operating doc:** `.claude/orchestrate-roadmap/` (state.json, friction-notes.md, runner-book.md, skill-friction.md). Phase-0 scaffolder creates these.
**Branch convention:** `phase/<id>-<short-name>` (e.g., `phase/2.1-scaffold`).
**Worktree convention:** `.claude/worktrees/phase-<id>-<short-name>/`.
**Base branch:** `master`.
**Total target:** ~2350 LOC across all five phases (under the 2500 ceiling).

---

## Prelude — locked user decisions

- **Workspace name:** `examples/showcase`. Sibling to `examples/starter-workspace` (the minimal canonical reference, untouched by this run) and `tests/e2e-app` (the Playwright harness, untouched by this run).
- **Toolchain:** Vite 6 + React 19 + TypeScript 5.7 + `shell-system: workspace:*` + `dockview-react`. Mirror `examples/starter-workspace/package.json` exactly; copy the `node ../../scripts/ensure-shell-built.mjs` predev/prebuild/pretypecheck/pree2e gates verbatim.
- **Port:** `5187` (starter=5186, e2e-app=5174).
- **Router:** plain pathname dispatcher. NO `react-router-dom` dep. Mirror `tests/e2e-app/src/App.tsx:23-49`. Bare `<a href>` for nav (full-document load between routes IS the desired per-route isolation).
- **Reusable internal component count:** ONE — `<ShowcasePage meta={{path, title, intro, primitives}} fullscreen?>`. NO `<Stack>`/`<Box>`/`<DemoStage>`/`<CodeBlock>` layer. Extract more only if a pattern repeats 8+ times across the routes.
- **Three-axis appearance className** on every route root: `shell-theme-default shell-mode-dark shell-style-voyager`. Matches `examples/starter-workspace/src/App.tsx:142`.
- **Code samples in routes:** NONE. The route file IS the sample. `<ShowcasePage>` renders a small "View source on disk: `src/routes/<name>.tsx`" link instead of inline syntax-highlighted code (saves a syntax-highlighter dep per AGENTS.md:20).
- **Variant toggles in routes:** ONLY on `/appearance` (the theme/mode/style switcher). All other routes are static-with-buttons.
- **Skill location:** `~/.claude/skills/shell-system-expert/` (user-global; mirrors `storybook-expert` / `reactflow-expert` shape).
- **Skill type:** reference (read-only knowledge load), NOT action. Description string makes this explicit so the harness doesn't auto-fire it for code-writing.
- **DAG declaration:** strict-sequential by default (P1 → P2 → P3 → P4 → P5). Phases 2/3/4 are independent of each other (consumer-stable lib means no cross-phase risk); the user MAY choose to dispatch P2/P3/P4 in parallel after P1 ships, but the default is sequential to preserve simple per-phase review.

---

## Source-doc claims verified at Phase 0

All references in this roadmap verify against this repo on master at the time of authoring:

- **`examples/starter-workspace/`** exists; canonical 252-LOC minimal reference. NOT modified by this run.
- **`tests/e2e-app/`** exists; canonical Playwright harness. NOT modified by this run.
- **`tests/e2e-app/src/App.tsx:23-49`** — pathname dispatcher pattern to copy verbatim.
- **`examples/starter-workspace/src/App.tsx:142`** — three-axis appearance className composition to copy.
- **`scripts/ensure-shell-built.mjs`** — lock-coordinated dist freshener; the four `pre*` scripts in `examples/starter-workspace/package.json:9-19` invoke it. Showcase copies all four.
- **Root `package.json` `ready` script** — chains `pnpm tokens && pnpm typecheck && pnpm check && pnpm lint && pnpm build && pnpm test && pnpm -r --filter "./examples/*" typecheck && pnpm -r --filter "./tests/*" typecheck && pnpm --filter e2e-app e2e && pnpm --filter starter-workspace e2e`. Phase 1 appends `&& pnpm --filter showcase e2e` to the tail.
- **`pnpm-workspace.yaml`** covers `examples/*` glob — new workspace requires NO edit to this file.
- **`src/index.ts`** — single source of truth for 50+ value exports + 60+ type exports across 17 modules. All showcase routes import from `'shell-system'` (the workspace package), never from deep paths.
- **`AGENTS.md:20`** — "No new UI-lib deps." Honored: no `react-router-dom`, no syntax-highlighter, no compound-component library.
- **`AGENTS.md:21`** — "No Storybook / Ladle / React Cosmos workshop hosts." Honored: showcase is a Vite app with route files, not a story-host.
- **`docs/demo-issues-for-rebuild.md`** — punch-list constraints honored throughout (per-route shape, ≤250 LOC per file, library primitives not hand-rolled, no e2e-driver buttons, no mock-data sprawl).
- **`docs/feature-map.md`** + **`docs/public-api.md`** — generated docs; will auto-regenerate on `pnpm run docs` and pick up zero changes (showcase adds no library exports).

---

## Decomposition rationale

Five phases. P1 establishes the workspace shell + shared `<ShowcasePage>` + landing — a foundation every other route depends on. P2/P3/P4 each ship 4-5 routes grouped by what they exercise (layout-shape primitives, dock + catalog + persistence, interaction primitives) — independent because the underlying lib is consumer-stable, but bundled to keep Critic surface manageable. P5 ships the two heaviest routes (`/command-palette` headliner composition + `/full-workspace` finale) AND the `shell-system-expert` skill — bundled because the skill's `references/composition-recipes.md` quotes from these two routes; authoring them in the same phase keeps the recipes accurate at commit time.

P5 gets DOUBLED dispatch (2 parallel Critics + post-integration verifier) per the `feedback_doubled_agent_dispatch_multi_phase` memory: it's the highest-blast-radius phase (composes every primitive at once + writes outside the repo). P1-4 stay single-Critic per `feedback_branch_worktree_per_phase_green_gate` — single-writer roles stay 1×.

DAG:

```
P1 (scaffold) ───┬─→ P2 (layout routes)
                 ├─→ P3 (dock + catalog + persistence)
                 ├─→ P4 (interaction primitives)
                 └─→ P5 (headliner + finale + skill)   [also depends on P2/P3/P4 for full primitive coverage in the recipes]
```

Default execution: strict-sequential P1 → P2 → P3 → P4 → P5. Optional parallel after P1: P2/P3/P4 in worktrees concurrently; P5 waits for all three to merge.

## Unresolved spec forks (USER DECISION, deferred to executor v4 A18)

Three ambiguities are LEFT UNRESOLVED at the spec level; the executor resolves them in-phase via the A18 JSDoc / @decision-block escape hatch.

- **P3 `/tool-catalog` route — which composition story to feature.** `composeRegistries` admits many shapes (per-system catalogs merged into one; per-mode catalogs; per-tool-type catalogs). Executor decides per A18; recommended: three small per-system catalogs (Editor / Inspector / Console-shape) composed into one. Documents the choice in a `// @decision` comment block at the top of `routes/tool-catalog.tsx`.

- **P5 `/command-palette` route — palette shape.** The palette is a `Dialog` containing a list of commands filtered by an input. The hard fork: how does the palette decide WHICH commands to show? Options: all registered commands; gated by `useActiveView()` to show only commands whose `when?` predicate matches the active panel; a hybrid (show all but visually de-emphasize gated-out ones). Executor decides per A18; recommended: hybrid (show all, gray out gated-out, sort gated-out below) — demonstrates the active-view integration without being overly clever. Document the choice in JSDoc on the route component.

- **P5 `shell-system-expert` skill — `description` string.** The trigger description determines when the skill auto-fires. Too narrow → misses cases; too broad → noise. Executor decides per A18; recommended: trigger on the literal substring `shell-system` OR any of the 17 primitive names in conversation OR when CWD is under `~/Cosmos/shell-system/`. Explicitly NOT trigger for `cosmos-creator` / `cosmos-figma-design-system` (sibling projects with different UI stacks). Document the choice as a one-line comment at the top of `SKILL.md` frontmatter.

A fourth potential fork (the `meta` export shape — typed `RouteMeta` vs structural?) is resolved by P1 declaring the type once in `shared/ShowcasePage.tsx` and re-using it across all routes; no per-route ambiguity remains after P1.

---

# Phase 1 — Scaffold + landing + smoke

Bootstraps the entire `examples/showcase/` workspace: package config, Vite + TS + Playwright setup, the pathname dispatcher in `App.tsx`, the single shared `<ShowcasePage>` component, the landing route at `/`, and a Playwright smoke spec that asserts the landing page mounts. Also extends the root `pnpm ready` script to add `pnpm --filter showcase e2e`.

## Files to edit

- `examples/showcase/package.json` (new) — copy `examples/starter-workspace/package.json` verbatim; rename `name` to `showcase`, bump dev port to `5187`, bump Playwright port to `5187`.
- `examples/showcase/tsconfig.json` (new) — copy from starter.
- `examples/showcase/vite.config.ts` (new) — copy from starter; bump `server.port` to `5187`.
- `examples/showcase/playwright.config.ts` (new) — copy from starter; bump `baseURL` to `http://localhost:5187`.
- `examples/showcase/index.html` (new) — copy from starter; bump `<title>` to "shell-system showcase".
- `examples/showcase/README.md` (new) — 30-line: what this workspace is, how to run it (`pnpm --filter showcase dev`), how it differs from starter-workspace + tests/e2e-app.
- `examples/showcase/src/main.tsx` (new) — copy from starter; same CSS imports including `dockview-react/dist/styles/dockview.css` and every per-axis appearance theme/style file (mirror `tests/e2e-app/src/main.tsx`).
- `examples/showcase/src/App.tsx` (new) — pathname dispatcher; mirror `tests/e2e-app/src/App.tsx:23-49` shape; routes record contains only `'/'` (landing) for P1.
- `examples/showcase/src/App.css` (new) — `html, body, #root { height: 100vh; margin: 0; }` + minimal showcase chrome (link colors, focus rings).
- `examples/showcase/src/shared/ShowcasePage.tsx` (new) — the ONE shared component. Props: `meta: ShowcasePageMeta` + `fullscreen?: boolean` + `children`. Renders a `<main>` with the three-axis appearance className, a header with title + intro + back-to-landing link + "view source" link, and the children below. Exports a `RouteMeta` (or `ShowcasePageMeta`) type used by every route's `meta` export.
- `examples/showcase/src/nav.tsx` (new) — the landing card grid component. Takes an array of `RouteMeta` and renders cards grouped by section (Layout / Tools / Interaction / Composition — sections derived from a `section: 'layout' | 'tools' | 'interaction' | 'composition'` field on RouteMeta). For P1 it's used only on `/`; P2+ adds entries as routes ship.
- `examples/showcase/src/routes/index.tsx` (new) — the `/` landing route. Imports ALL `meta` exports from sibling route files (only its own for P1; grows in P2-5), passes to `<Nav>`, wraps in `<ShowcasePage>`.
- `examples/showcase/e2e/routes-mount.spec.ts` (new) — Playwright smoke. For P1: one test asserting `/` mounts, the `<h1>` has the expected text, zero console errors. P2-5 extend this with one test per route.
- `package.json` (root) — `scripts.ready` appends ` && pnpm --filter showcase e2e` to the tail.

## Files NOT to touch

- `examples/starter-workspace/**` — untouched by this run (per user instruction "keep the simple demo as is").
- `tests/e2e-app/**` — untouched.
- `src/**` — library is consumer-stable.
- `pnpm-workspace.yaml` — `examples/*` glob already covers the new dir.
- Every other example app, doc, ADR, friction note.

## Design constraints

- `<ShowcasePage>` is the ONLY shared component this run extracts. Do not pre-extract `<Stack>`/`<Box>`/`<DemoStage>`/`<CodeBlock>`. The 2026 React composition research (Phase 1 of the plan-mode session that authored this roadmap) explicitly warned against premature abstraction; the user's `simplify` skill rule is "earn each component."
- `RouteMeta` (or `ShowcasePageMeta`) is the SOLE typed contract between routes and the landing. Shape: `{ path: string; title: string; intro: string; primitives: readonly string[]; section: 'layout' | 'tools' | 'interaction' | 'composition'; }`. Define it ONCE in `shared/ShowcasePage.tsx` and re-export so each route imports it.
- Routes do NOT use lazy imports / dynamic imports. The pathname dispatcher's routes record is statically typed and statically imported. Bundle size is irrelevant for an internal demo.
- The landing's "view source on disk" link is a plain `<a href>` with `target="_blank"` pointing to `https://github.com/<user>/shell-system/blob/master/examples/showcase/src/routes/<name>.tsx`. If the GitHub URL shape is unknown, fall back to a plain text label "src/routes/<name>.tsx" (no link). Executor probe #4 verifies the GitHub URL shape from the repo's remote.
- The Playwright smoke spec must not depend on the landing's exact text — assert structure (`<h1>` exists, the page mounts without throwing) not copy. Lets P2-5 evolve the intro prose freely.
- Default styling is minimal: system-ui sans, comfortable 16px base, modest padding. NO custom CSS framework. The `<ShowcasePage>` renders a thin top bar + content area; nothing fancier.
- Use React 19 idioms throughout: function components, hooks, plain `useState`. NO `useMemo`/`useCallback` unless profiled (React Compiler handles auto-memoization).

## Shape

```tsx
// examples/showcase/src/shared/ShowcasePage.tsx (skeleton, ~50 LOC)
import * as React from 'react';

export type RouteMeta = {
  path: string;
  title: string;
  intro: string;
  primitives: readonly string[];
  section: 'layout' | 'tools' | 'interaction' | 'composition';
};

type ShowcasePageProps = {
  meta: RouteMeta;
  fullscreen?: boolean;
  children: React.ReactNode;
};

export function ShowcasePage({ meta, fullscreen, children }: ShowcasePageProps) {
  return (
    <main className="shell-theme-default shell-mode-dark shell-style-voyager">
      <header>
        <a href="/">← Showcase</a>
        <h1>{meta.title}</h1>
        <p>{meta.intro}</p>
        <a href={sourceUrl(meta.path)} target="_blank" rel="noreferrer">
          View source: src/routes{meta.path === '/' ? '/index' : meta.path}.tsx
        </a>
      </header>
      <section data-fullscreen={fullscreen ? '' : undefined}>{children}</section>
    </main>
  );
}
```

```tsx
// examples/showcase/src/App.tsx (skeleton, ~30 LOC)
import { IndexRoute } from './routes/index';

const routes: Record<string, React.ComponentType> = {
  '/': IndexRoute,
  // P2-5 extend this record
};

export function App() {
  const Route = routes[window.location.pathname] ?? IndexRoute;
  return <Route />;
}
```

## Verification

- `pnpm --filter showcase dev` starts on port 5187 without console errors.
- `pnpm --filter showcase typecheck` → exit 0.
- `pnpm --filter showcase build` → exit 0 (Vite production build).
- `pnpm --filter showcase e2e` → 1 spec passing (the landing-mount smoke).
- `pnpm ready` from repo root → green (now includes the new showcase e2e on the tail).
- `git -C <worktree> diff --stat master..` → ~400 LOC across ~14 files.

## Probes

```json
[
  {
    "id": "starter-workspace-package-json-verbatim",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/examples/starter-workspace/package.json end-to-end. Report the exact `scripts` section keys + values, the `dependencies` block, and the `name`/`private`/`type` fields. Output one line: 'PROBE-FINDING: starter-workspace-package-json-verbatim — scripts=<comma-separated-keys> deps=<comma-separated-deps> name=<name>'."
  },
  {
    "id": "e2e-app-app-tsx-dispatcher-shape",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/src/App.tsx lines 1-50. Report the exact shape of the pathname dispatcher (routes record type, the `??` fallback target, whether it uses `window.location.pathname` or a router lib). Output one line: 'PROBE-FINDING: e2e-app-app-tsx-dispatcher-shape — routes-type=<verbatim> fallback=<route-name> location=<window.location.pathname|router>'."
  },
  {
    "id": "root-ready-script-tail",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/package.json scripts.ready end-to-end. Report the exact value verbatim. Output one line: 'PROBE-FINDING: root-ready-script-tail — value=<verbatim>'. The executor will append ` && pnpm --filter showcase e2e` to the tail and update this script."
  },
  {
    "id": "github-remote-url-shape",
    "prompt": "Run `git -C /Users/ryanpederson/Cosmos/shell-system remote get-url origin` and report the URL. Derive the canonical github.com/<owner>/<repo>/blob/master/<path> URL shape from it (or report 'no-github-remote' if not a github URL). Output one line: 'PROBE-FINDING: github-remote-url-shape — origin=<verbatim> blob-prefix=<https://github.com/<owner>/<repo>/blob/master/|n/a>'. The executor uses the blob prefix in <ShowcasePage>'s 'view source' link."
  },
  {
    "id": "starter-main-tsx-css-imports",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/examples/starter-workspace/src/main.tsx and /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/src/main.tsx. Report the exact CSS import list each file uses (dockview, shell-system preset, per-axis theme/mode/style files). Output one line: 'PROBE-FINDING: starter-main-tsx-css-imports — starter=<count> e2e-app=<count> diff=<filenames in e2e-app not in starter>'. The showcase needs e2e-app's wider import set so the appearance route's switcher works."
  }
]
```

---

# Phase 2 — Layout-shape routes

Five routes covering the substrate / layout primitives: shell + regions, panel + icons, toolbar, splitters, and appearance (the theme/mode/style switcher demo). Each route is independently mergeable; bundled in one phase to keep Critic surface manageable.

## Files to edit

- `examples/showcase/src/routes/shell-regions.tsx` (new) — `<Shell>` with all 6 regions populated; each region's `<Panel.Header>` carries a `<ShellRegionToggle>` for that region. Mirrors the harness composition route conceptually but with intro prose + polish.
- `examples/showcase/src/routes/panels-icons.tsx` (new) — four `<Panel>` instances (Files / Outline / Inspector / Console) inside a `<SplitSurface>`, each with `<Panel.Header icon={<Gear/>} actions={[<PanelAction icon={<Kebab/>} aria-label="more"/>]}>`. Includes a section below the panels rendering every exported icon once with its name label.
- `examples/showcase/src/routes/toolbar.tsx` (new) — five `<Toolbar>` instances showing `Toolbar.Item` / `Toolbar.Label` / `Toolbar.Spacer` / `Toolbar.Divider` combinations, active state, disabled state, tone variants.
- `examples/showcase/src/routes/splitters.tsx` (new) — top section: a standalone `<Splitter>` over two `<Panel>` content areas. Bottom section: a `<SplitSurface>` with three panes. Demonstrates both controlled-Splitter and uncontrolled-SplitSurface patterns.
- `examples/showcase/src/routes/appearance.tsx` (new) — THE one route with intentional variant toggles. Renders a `<Shell>` whose className is rebuilt from three `useState`s (theme, mode, style). Toolbar at the top with three button groups. Mirrors `tests/e2e-app/src/routes/styles.tsx` patterns but with consumer-facing labels and polish.
- `examples/showcase/src/App.tsx` (modify) — register the five new routes in the routes record.
- `examples/showcase/e2e/routes-mount.spec.ts` (modify) — add one smoke test per new route.

## Files NOT to touch

- Same denylist as Phase 1.

## Design constraints

- Every route exports `meta: RouteMeta` and a named function component (e.g., `ShellRegionsRoute`). The `meta.section` value for these five routes is `'layout'`.
- Each route stays under 150 LOC. The appearance route is the largest (the theme/mode/style switcher state + handlers); should still land under 130 LOC.
- Use the library's exported `<ShellRegionToggle>` for region collapse — do NOT hand-roll toggle buttons. The friction-note about "use library primitives, not hand-rolled UI" (from the demo-issues-for-rebuild punch-list) is binding.
- The `panels-icons` route must reference all 11 icons by name at least once: `Gear`, `Kebab`, `ChevronDown`, `ChevronRight`, `Close`, `Plus`, `Refresh`, `DragHandle`, `Folder`, `Info`, `Play`. Either as `<Panel.Header icon>` placements or in the icon-grid section below.
- The appearance route uses `useState` for the three axes; NO context, NO useReducer. Three pieces of state with three button-onClick handlers — no shared abstraction.
- No e2e-driver-only buttons. Every button on every route does something a human user would actually want to do.

## Verification

- Each of the five new routes mounts at its path and renders the expected `<h1>` (test in `routes-mount.spec.ts`).
- `pnpm --filter showcase typecheck` → exit 0.
- `pnpm --filter showcase e2e` → 6 tests passing (1 landing from P1 + 5 new).
- `pnpm ready` → green.
- Manual smoke: open each route in a browser, confirm the visible appearance changes when the appearance route's switcher fires.

## Probes

```json
[
  {
    "id": "shell-region-toggle-usage-precedent",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/src/routes/region-toggle.tsx end-to-end and /Users/ryanpederson/Cosmos/shell-system/examples/starter-workspace/src/App.tsx lines 60-75 (around ShellRegionToggle usage). Report the canonical prop set passed to ShellRegionToggle, especially the `region` prop's accepted values. Output one line: 'PROBE-FINDING: shell-region-toggle-usage-precedent — region-values=<comma-separated> required-props=<list>'."
  },
  {
    "id": "panel-header-icon-and-actions-shape",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/src/panel/panel.tsx and panel-action.tsx. Report the exact props Panel.Header accepts (specifically `icon` and `actions`) and how PanelAction is typically composed (does it require aria-label? does it accept children?). Output one line: 'PROBE-FINDING: panel-header-icon-and-actions-shape — header-icon-type=<verbatim> header-actions-type=<verbatim> panel-action-required-props=<list>'."
  },
  {
    "id": "toolbar-subcomponents-list",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/src/toolbar/toolbar.tsx and identify all exported subcomponents on the Toolbar object (Toolbar.Item, Toolbar.Label, Toolbar.Spacer, Toolbar.Divider, etc.). Report the full list + their accepted prop highlights (tone? active? disabled?). Output one line: 'PROBE-FINDING: toolbar-subcomponents-list — subcomponents=<comma-separated> notable-props=<list>'."
  },
  {
    "id": "appearance-axis-class-names-and-precedent",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/src/routes/styles.tsx end-to-end. Report the exact set of theme / mode / style className values it cycles through (e.g., 'shell-theme-default', 'shell-mode-dark', 'shell-style-voyager') and the toolbar shape it uses for switching. Output one line: 'PROBE-FINDING: appearance-axis-class-names-and-precedent — themes=<list> modes=<list> styles=<list> switcher-shape=<toolbar-button-group|other>'."
  }
]
```

---

# Phase 3 — Dock + catalog + persistence

Three routes covering the runtime-layout-mutation primitives: dock surface (with add + replace gestures that produce VISIBLE changes — closes the "Swap window does nothing" failure mode from the punch-list), tool catalog (composeRegistries + AddToolMenu + makePanelSpecFromToolPick), and persistence (useLocalStorageLayout + useVersionedStorage v1→v2 migration).

## Files to edit

- `examples/showcase/src/routes/dock-basics.tsx` (new) — a `<DockSurface>` with two initial tabs. Toolbar buttons: "Add panel" (calls `addDockPanel` with a deterministic id) and "Replace active" (calls `replaceDockPanel` swapping the active panel's `params` so the panel header text visibly changes). Per the punch-list, both buttons MUST produce visible change.
- `examples/showcase/src/routes/tool-catalog.tsx` (new) — three small per-system catalogs (e.g., Editor catalog with one tool, Inspector catalog with one tool, Console catalog with one tool — each tool's component is a 5-LOC inline `<div>` reading its `params`); composed via `composeRegistries` into a single registry passed to `<DockSurface>`; a toolbar `<AddToolMenu>` lets the user pick a tool and `addDockPanel` mounts it via `makePanelSpecFromToolPick`. Resolves A18 fork #1 (per-system catalog shape).
- `examples/showcase/src/routes/persistence.tsx` (new) — two sections. Top: a `<Shell>` whose shell layout + dock layout both persist via `useLocalStorageLayout` with a deterministic localStorage key; "clear storage" button resets. Bottom: a `useVersionedStorage` demo with a "load v1 snapshot" button that seeds localStorage with a v1-shaped blob; the hook auto-migrates to v2; output shows the migrated v2 value.
- `examples/showcase/src/App.tsx` (modify) — register the three new routes.
- `examples/showcase/e2e/routes-mount.spec.ts` (modify) — add one smoke test per new route; for `/dock-basics`, also test that the "Add panel" button creates a new visible tab.

## Files NOT to touch

- Same denylist as Phase 1.

## Design constraints

- `meta.section` for these three routes is `'tools'`.
- The `dock-basics` route's "Add panel" button MUST result in a new tab visible in the DOM (Playwright spec asserts this past click). Likewise "Replace active" must change the active panel's rendered header text. These two assertions close the "Swap does nothing" / "Update does nothing" failure mode from `docs/demo-issues-for-rebuild.md` §"Known-broken gestures".
- The `tool-catalog` route's three catalogs each define exactly ONE tool. No mock-data sprawl. Each tool component is a 5-LOC inline `<div>{params.label}</div>` style; no rich-content mock data, no `mock-db.ts`-style files.
- The `persistence` route's `useLocalStorageLayout` key is unique to this route (e.g., `showcase.persistence.v1`) so it doesn't collide with starter-workspace's storage.
- `useVersionedStorage` v1→v2 demo: the v1 schema is a 3-field object; v2 adds one renamed field. Migration is a 5-line function. The demo's point is the MECHANISM, not the data — keep the schemas trivial.
- Per-route LOC target: dock-basics ~140, tool-catalog ~170 (it has the most wiring), persistence ~150.

## Verification

- Each of the three new routes mounts (Playwright smoke).
- `/dock-basics` "Add panel" button creates a visible new tab (Playwright assertion).
- `/dock-basics` "Replace active" button visibly changes the active panel's header.
- `/tool-catalog` "Add tool…" menu opens, listing all three composed tools.
- `/persistence` localStorage round-trip works (load v1 → see v2 output).
- `pnpm --filter showcase e2e` → 11 tests passing (6 from P1+P2 + 5 new including 2 click-assertions on dock-basics).
- `pnpm ready` → green.

## Probes

```json
[
  {
    "id": "dock-replace-route-precedent",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/src/routes/dock-replace.tsx end-to-end. Report the exact addDockPanel + replaceDockPanel call shapes, including the panel spec shape (tools, params, position) and how visible-change is asserted in the corresponding Playwright spec. Output one line: 'PROBE-FINDING: dock-replace-route-precedent — addDockPanel-args=<verbatim> replaceDockPanel-args=<verbatim> visible-change-mechanism=<header-text|params-change|other>'."
  },
  {
    "id": "tool-catalog-route-precedent",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/src/routes/tool-catalog.tsx end-to-end. Report the canonical composeRegistries + defineTool + AddToolMenu + makePanelSpecFromToolPick wiring sequence. Output one line: 'PROBE-FINDING: tool-catalog-route-precedent — registry-count=<N> tool-count-per-registry=<N> wiring-order=<comma-separated-call-sequence>'."
  },
  {
    "id": "use-versioned-storage-migrate-api",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/src/persistence/use-versioned-storage.ts. Report the exact options shape (version, migrate function signature, fallback recovery semantics). Output one line: 'PROBE-FINDING: use-versioned-storage-migrate-api — options=<verbatim type> migrate-signature=<verbatim> fallback-on-corruption=<yes|no>'."
  },
  {
    "id": "use-local-storage-layout-precedent",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/examples/starter-workspace/src/App.tsx around the useLocalStorageLayout usage (line 14 + lines 120-155 per the prior audit). Report the exact storage key naming convention and the setter wiring (does it integrate with Shell's onSizesChange? With DockSurface's onLayoutChange?). Output one line: 'PROBE-FINDING: use-local-storage-layout-precedent — storage-key-shape=<verbatim> shell-wiring=<onSizesChange|other> dock-wiring=<onLayoutChange|other>'."
  }
]
```

---

# Phase 4 — Interaction primitives

Four routes covering the recently-shipped interaction primitives in isolation: disclosure (with all three Reveal mount policies), toast, dialog, tooltip. Mirrors the e2e-app routes for these but adds human-consumer polish (intro prose, no test-only IDs, more readable button labels).

## Files to edit

- `examples/showcase/src/routes/disclosure.tsx` (new) — three sections, each driven by its own `useDisclosure` + `<Reveal mountPolicy="lazy" | "always" | "unmount">`. Each section shows a status readout of what mounted (so the difference between policies is visible).
- `examples/showcase/src/routes/toast.tsx` (new) — `useToast` + `<Toaster>` outlet. Four push buttons (info, warning, error, sticky with `durationMs: Infinity`) + clear-all. Plus a bonus: a `<Shell>` with a `<Toolbar>` item that ALSO pushes a toast, demonstrating the context flow from anywhere in the tree.
- `examples/showcase/src/routes/dialog.tsx` (new) — the ~80 LOC tight one. A single confirm-delete button → `<Dialog>` with cancel + delete buttons that both call `dialog.hide()`. Closes-on-backdrop and closes-on-escape both work by default.
- `examples/showcase/src/routes/tooltip.tsx` (new) — three trigger buttons each with `<Tooltip>` at different placements (top, right, bottom). Show + hide delay sliders are NOT included (avoiding the prop-slider anti-pattern); the delays are hardcoded to readable defaults.
- `examples/showcase/src/App.tsx` (modify) — register the four new routes.
- `examples/showcase/e2e/routes-mount.spec.ts` (modify) — add one smoke test per new route.

## Files NOT to touch

- Same denylist as Phase 1.

## Design constraints

- `meta.section` for these four routes is `'interaction'`.
- The toast route's bonus `<Shell>` + `<Toolbar>` demo is a single nested `<Shell>` inside the page — not a full Shell taking over the route. The point is to show "useToast pushes from anywhere via context" — keep it small (~30 LOC).
- The dialog route hits the 80-LOC target — the tightest demo in the showcase. If it grows past 100 LOC, something is over-elaborated.
- The tooltip route's three placements MUST visibly differ. The Playwright smoke verifies each tooltip appears in the expected screen quadrant relative to its trigger.
- No `data-testid` attributes anywhere in these routes (those are for the e2e-app harness). Playwright uses role + name queries.
- LOC targets: disclosure ~110, toast ~110 (including the bonus Shell), dialog ~80, tooltip ~90. Total ~390.

## Verification

- Each of the four new routes mounts (Playwright smoke).
- Toast: clicking each push button results in a `[role="status"]` or `[role="alert"]` appearing in the DOM (assertion past click).
- Dialog: clicking the trigger results in `[role="dialog"]` appearing; clicking cancel removes it.
- Tooltip: focusing each trigger results in `[role="tooltip"]` appearing.
- `pnpm --filter showcase e2e` → ~17 tests passing.
- `pnpm ready` → green.

## Probes

```json
[
  {
    "id": "reveal-mount-policy-route-precedent",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/src/routes/reveal-mount-policy.tsx end-to-end. Report how the three mount policies (lazy, always, unmount) are demonstrated and how the 'what mounted' status is rendered. Output one line: 'PROBE-FINDING: reveal-mount-policy-route-precedent — policies-demo-shape=<one-shared-disclosure|three-separate-disclosure> status-render=<inline-text|other>'."
  },
  {
    "id": "toast-push-from-anywhere-pattern",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/src/toast/use-toast.ts JSDoc and /Users/ryanpederson/Cosmos/shell-system/examples/starter-workspace/src/App.tsx around lines 41-55 (NotifyButton). Confirm useToast() reads from a context populated by <Toaster> (or by ToastProvider). Report whether <Toaster> establishes the context or a separate provider does. Output one line: 'PROBE-FINDING: toast-push-from-anywhere-pattern — context-establisher=<Toaster|ToastProvider|other> consumer-call=<useToast()|other>'."
  },
  {
    "id": "dialog-confirm-delete-precedent",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/examples/starter-workspace/src/App.tsx around lines 60-75 (ConfirmDeleteButton). Report the exact composition: useDialog() destructuring, getTriggerProps target, Dialog children pattern, hide() call sites. Output one line: 'PROBE-FINDING: dialog-confirm-delete-precedent — useDialog-returns=<verbatim destructure> dialog-children-shape=<verbatim>'."
  },
  {
    "id": "tooltip-placement-default-and-delays",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/src/tooltip/types.ts. Report the default values for placement and showDelayMs/hideDelayMs (or whether they're required). Output one line: 'PROBE-FINDING: tooltip-placement-default-and-delays — placement-default=<verbatim> showDelayMs-default=<value-or-required> hideDelayMs-default=<value-or-required>'."
  }
]
```

---

# Phase 5 — Composition headliner + finale + skill refresh

The two heaviest routes, plus a targeted update to the existing `shell-system-expert` Skill. P5 ships:

1. `/command-palette` — the headliner composition route demonstrating four primitives wired together (commands + keybindings + active-view + dialog). This is the single most valuable demo gap-closure vs the e2e-app harness, which has ZERO routes covering all four.
2. `/full-workspace` — the vibe-check finale: a small functional workspace using every primitive cohesively, capped at 200 LOC by reusing the idioms established in P2-4.
3. `~/.claude/skills/shell-system-expert/` — REFRESH (not author — the skill was authored ahead of this run on 2026-05-18 via `/skill-creator:skill-creator`; see existing SKILL.md + `references/{composition-recipes,forbidden-patterns,primitive-cheatsheet}.md`). The refresh updates SKILL.md's "Canonical composition patterns" table to point at the newly-shipped showcase routes (`/Users/ryanpederson/Cosmos/shell-system/examples/showcase/src/routes/*.tsx`) as the canonical HUMAN-consumer references, supplementing the existing e2e-app citations.

P5 receives DOUBLED dispatch per `feedback_doubled_agent_dispatch_multi_phase`: 2 parallel Critics (Critic-A standard + Critic-B angle-split on composition + skill quality) + a post-integration verifier that mounts both routes in headless Playwright AND reads `SKILL.md` back to verify the refresh landed and structure is intact.

## Files to edit

- `examples/showcase/src/routes/command-palette.tsx` (new) — 200 LOC. Wraps a small `<Shell>` in `<CommandRegistryProvider>` + `<ActiveViewProvider dockviewApi={api}>`. Mounts ~6 commands via `<CommandContributor>`. `useKeybinding({ key: 'Cmd+K', command: 'palette.open' })` opens a `<Dialog>` containing a `<input>` and a filtered list of commands. Two commands gate via `when: () => activeViewId === 'editor'` to demonstrate active-view integration. Resolves A18 fork #2 (hybrid presentation — show all, gray out gated-out).
- `examples/showcase/src/routes/full-workspace.tsx` (new) — 200 LOC ceiling. A small but functional workspace: `<Shell>` with `<Toolbar>` (incl. PanelActions with tooltips); `<DockSurface>` with 3 tools from a composed registry; `<ActiveViewProvider>`; `<Toaster>`; the command palette mounted at Cmd+K (reuse the palette component from `routes/command-palette.tsx` if extraction is clean; otherwise inline a smaller version); `useLocalStorageLayout` for persistence. The point: every primitive together, no broken gestures.
- `examples/showcase/src/App.tsx` (modify) — register the two new routes.
- `examples/showcase/e2e/routes-mount.spec.ts` (modify) — add smoke + light interaction asserts: `/command-palette` opens-on-Cmd-K; `/full-workspace` mounts with the dock layout populated.
- `~/.claude/skills/shell-system-expert/SKILL.md` (EDIT — exists since 2026-05-18). Refresh the "Canonical composition patterns" table to add showcase-route citations alongside the existing e2e-app citations. The note "After `examples/showcase/` ships, this table will get updated" in the current SKILL.md is the exact hook for this edit.
- `~/.claude/skills/shell-system-expert/references/composition-recipes.md` (EDIT — exists). Add 1-2 NEW recipes pulled from the showcase routes (e.g., command palette wiring from `/command-palette` route) if they show patterns NOT already in the recipes file. Don't duplicate existing recipes.
- `~/.claude/skills/shell-system-expert/references/forbidden-patterns.md` (likely NO-EDIT — extracted from AGENTS.md, only update if AGENTS.md itself changed during the run).
- `~/.claude/skills/shell-system-expert/references/primitive-cheatsheet.md` (likely NO-EDIT — covers all 17 modules; only update if showcase work surfaced a new primitive, which would be out-of-scope for this run).

## Files NOT to touch

- Same denylist as Phase 1.
- Other Skills under `~/.claude/skills/` — only the new `shell-system-expert/` directory is created.

## Design constraints

- `meta.section` for `command-palette` and `full-workspace` is `'composition'`.
- The `command-palette` route MUST gate at least 2 commands via `useActiveView()` to demonstrate the integration. The palette shows all commands; gated-out ones are visually de-emphasized (gray text, sorted to the bottom) — NOT hidden. Resolves A18 fork #2.
- The `full-workspace` route MUST stay ≤ 200 LOC. If it grows, extract one component to the route file's bottom (do NOT extract to `shared/`). If even that doesn't fit, the route is doing too much — cut a feature, don't extract a shared abstraction.
- Both routes pass `pnpm ready` AND visually demonstrate every wired primitive without broken gestures (per the punch-list).
- `SKILL.md` frontmatter `description` resolves A18 fork #3: trigger on `shell-system` OR any of the 17 primitive names OR CWD under `~/Cosmos/shell-system/`. Explicitly NOT trigger for `cosmos-creator` / `cosmos-figma-design-system`.
- `SKILL.md` body is ≤ 400 LOC. References subdir adds another ~200 LOC across the 3 files. Total skill payload ~600 LOC.
- The skill's "canonical composition patterns" section uses ABSOLUTE paths (`/Users/ryanpederson/Cosmos/shell-system/examples/showcase/src/routes/command-palette.tsx`) so the AI session reading the skill can `Read` the actual file. Relative paths would silently break when the skill loads outside the repo.
- The skill bundles NO `templates/` (it's a reference skill, not action skill).

## Verification

- `/command-palette` route: pressing Cmd+K (or Ctrl+K depending on platform) opens the palette in a dialog; pressing Escape closes it; gated commands appear visually de-emphasized when active view is NOT 'editor'.
- `/full-workspace` route: dock layout renders 3 tools; toolbar items work; pushing a toast from a tool's button shows the toast; opening the palette works.
- `pnpm --filter showcase e2e` → ~21 tests passing (17 from P1-4 + 4 new spanning the two composition routes).
- `pnpm ready` → green.
- Skill verification (post-integrator): the verifier agent reads `~/.claude/skills/shell-system-expert/SKILL.md` and asserts: (a) frontmatter contains `name`, `description`, valid model, (b) description contains the trigger substring `shell-system`, (c) body links to ≥ 3 showcase routes by absolute path, (d) body links to ≥ 1 ADR.
- Manual: user opens the skill in their editor and reads it end-to-end; confirms it'd be useful for a future AI session.

## Probes

```json
[
  {
    "id": "command-palette-prior-art-in-repo",
    "prompt": "Grep /Users/ryanpederson/Cosmos/shell-system/src/ and /Users/ryanpederson/Cosmos/shell-system/tests/e2e-app/ for any prior command-palette implementation. Report whether any exists. Output one line: 'PROBE-FINDING: command-palette-prior-art-in-repo — exists=<yes|no> location=<file:line|none>'. The executor uses this to know whether to author from scratch (likely yes — no prior art expected)."
  },
  {
    "id": "use-keybinding-cmd-vs-ctrl-platform-detection",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/src/keybindings/parse-key.ts and the Cmd vs Ctrl handling. Confirm 'Cmd+K' on the binding string resolves to Cmd on macOS, Ctrl elsewhere. Output one line: 'PROBE-FINDING: use-keybinding-cmd-vs-ctrl-platform-detection — Cmd-resolves-to=<verbatim platform behavior> verified-at=<file:line>'."
  },
  {
    "id": "active-view-provider-dockview-bridge-shape",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/src/focus/active-view-context.tsx end-to-end. Report the exact prop name + type for the dockview API on ActiveViewProvider and how it bridges to useActiveView's activeViewId. Output one line: 'PROBE-FINDING: active-view-provider-dockview-bridge-shape — provider-prop=<verbatim name+type> bridge-mechanism=<verbatim>'."
  },
  {
    "id": "existing-reference-skill-frontmatter-shape",
    "prompt": "Read /Users/ryanpederson/.claude/skills/storybook-expert/SKILL.md frontmatter (top of file). Report the exact YAML keys + values used. Also check /Users/ryanpederson/.claude/skills/reactflow-expert/SKILL.md for the same. Output one line: 'PROBE-FINDING: existing-reference-skill-frontmatter-shape — keys=<comma-separated> model-value=<verbatim> tools-value=<verbatim or absent>'. The new shell-system-expert skill mirrors this shape."
  },
  {
    "id": "agents-md-forbidden-patterns-extraction-shape",
    "prompt": "Read /Users/ryanpederson/Cosmos/shell-system/AGENTS.md end-to-end. Identify the forbidden-patterns block AND the intentional-weirdness block (sections that read 'do NOT X' or describe surprising-but-correct invariants). Report line ranges for each so the skill's references/forbidden-patterns.md can extract them. Output one line: 'PROBE-FINDING: agents-md-forbidden-patterns-extraction-shape — forbidden-block=<line-range> weirdness-block=<line-range>'."
  }
]
```

---

## Copy-paste prompts for manual per-phase execution

When ready to run the showcase build, the recommended path is `/orchestrate-roadmap` pointed at this doc. As a fallback (or for per-phase manual iteration), the following copy-paste prompts kick off each phase via plan-mode independently. Each prompt is self-contained — it tells the agent which phase to execute and where to find the spec.

### Phase 1 kickoff

```
/plan Execute Phase 1 (Scaffold + landing + smoke) of /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md. Read the roadmap doc to extract this phase's Files-to-edit / Files-NOT-to-touch / Design-constraints / Shape / Verification / Probes. Run the probes first, then implement, then verify via `pnpm ready`. Commit on phase/1-scaffold worktree+branch. Do NOT merge — wait for user review.
```

### Phase 2 kickoff

```
/plan Execute Phase 2 (Layout-shape routes) of /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md. Phase 1 must already be merged to master. Read the roadmap doc to extract this phase's spec. Run probes, implement, verify via `pnpm ready`. Commit on phase/2-layout-routes worktree+branch.
```

### Phase 3 kickoff

```
/plan Execute Phase 3 (Dock + catalog + persistence) of /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md. Phase 1 must already be merged. Read the roadmap doc to extract this phase's spec. Run probes, implement, verify via `pnpm ready`. Commit on phase/3-dock-catalog-persistence worktree+branch.
```

### Phase 4 kickoff

```
/plan Execute Phase 4 (Interaction primitives) of /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md. Phase 1 must already be merged. Read the roadmap doc to extract this phase's spec. Run probes, implement, verify via `pnpm ready`. Commit on phase/4-interaction-primitives worktree+branch.
```

### Phase 5 kickoff

```
/plan Execute Phase 5 (Composition headliner + finale + skill) of /Users/ryanpederson/Cosmos/shell-system/docs/roadmap-showcase.md. Phases 1-4 must already be merged. Read the roadmap doc to extract this phase's spec. Run probes (5 probes), implement BOTH the showcase routes AND the ~/.claude/skills/shell-system-expert/ files, verify via `pnpm ready` AND by reading SKILL.md back to confirm structure. This phase warrants doubled-critic dispatch (Critic-A standard + Critic-B angle-split on composition + skill quality). Commit on phase/5-composition-and-skill worktree+branch.
```

---

## Post-run

After Phase 5 merges:

1. **Drift audit** (read-only): mirrors the audit in `RUN-COMPLETE.md` for the IDE-Style Behaviors run. Verifies commit existence + commit-stat tolerance + worktree cleanup + repo health (`pnpm ready` from master).
2. **Update `docs/demo-issues-for-rebuild.md`** header to "FULFILLED by examples/showcase at commit `<final-merge-sha>`." Content body stays as-is for historical reference.
3. **Write `RUN-COMPLETE.md`** summarizing the run (overwriting the IDE-Style Behaviors RUN-COMPLETE — that one will already be archived in `.claude/orchestrate-roadmap/ide-behaviors-run-archive/` by the Phase 0 scaffolder per the `disclosure-run-archive` precedent).
4. **Push to origin/master** ONLY after user approves the run-complete report.

Run is then closed. Future AI sessions working in shell-system auto-load `shell-system-expert` and get instant context.
