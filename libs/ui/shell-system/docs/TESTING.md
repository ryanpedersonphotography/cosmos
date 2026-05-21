# Testing

A short map of what each test layer proves and where to add new tests. For repo-level operating rules, see `../AGENTS.md`. For architecture, see `../ARCHITECTURE.md`.

## Layers

### Unit / integration — `tests/*.test.{ts,tsx}`

Vitest + jsdom + `@testing-library/react`. Per-primitive behavior tests (e.g. `tests/panel.test.tsx`, `tests/dock-surface.test.tsx`). What they prove: rendered DOM, prop pass-through, controlled-vs-uncontrolled paths, hook return shapes, dev-mode warnings.

When adding a prop that forwards to a wrapped third-party component, the test must observe a DOM/public-contract effect that requires the prop to have been forwarded — not just that the wrapper didn't crash. (See the `dockviewTheme` test in `tests/dock-surface.test.tsx` for the canonical pattern.)

### CSS exports — `tests/css-exports.test.ts`

Asserts `dist/*.css` files exist after `pnpm build` and contain expected selectors. Also asserts every public CSS file is declared in `package.json` `exports` (so consumer `import 'shell-system/foo.css'` doesn't throw `ERR_PACKAGE_PATH_NOT_EXPORTED`). Covers `preset.css`, `foundation.css`, `components.css`, all themes, all styles, and `dockview-theme.css`.

### Cascade invariant — `tests/cascade-invariant.test.ts`

Build-time check: every theme×mode CSS file re-emits its `*-color` aliases (`--shell-bg-2-color: hsl(var(--shell-bg-2))`) inside its own selector. Per W3C CSS Custom Properties Level 1, `var()` inside a custom-property substitutes at computed-value time — without redeclaring at every theme scope, descendants would inherit the alias resolved against the wrong theme's channels. (See ADR-0001.)

### Architecture invariants — `tests/architecture-invariants.test.ts`

Executable architectural law. Enforces:

- **Curated public-export check** — a hand-maintained list of core symbols (Shell, Panel, useShell, createToolRegistry, etc.) must appear in both `src/index.ts` and `ARCHITECTURE.md` §2. Lightweight guard against accidental removal of load-bearing exports; NOT a complete `src/index.ts` ↔ ARCHITECTURE.md cross-check (`docs/public-api.md` is the auto-generated complete map).
- **Style/theme content purity** — style files declare style-axis tokens only; theme files declare color/palette only.
- **Stale-CSS guard** — legacy filenames from past renames must not exist on disk.
- **Privacy boundary** — `examples/*` doesn't import `src/internal/*`.
- **Examples isolation** — `src/*` doesn't import `examples/*`.
- **DockView containment (src/+tests)** — `dockview-react` access in `src/` and `tests/` is restricted to `src/dock-surface/*` + `src/types/*` + `tests/**`.
- **DockView containment (examples)** — examples may import `'dockview-react/dist/styles/dockview.css'` (third-party structural CSS) but NEVER `'dockview-react'` React APIs directly; consumer code reaches DockView through `<DockSurface>`.
- **Deep-import discipline** — examples don't deep-import `'shell-system/src/...'` or `'shell-system/dist/...'`.
- **Generated-doc freshness** — `docs/feature-map.md` and `docs/public-api.md` are byte-identical to a fresh `pnpm docs` run.
- **Import-parser regression** — synthetic-input checks that `parseImportPaths` catches every ESM import shape (named, default, namespace, type, mixed, side-effect, dynamic, re-export). Locks in coverage after a previous version of the regex silently missed named imports.

When you add a new architectural rule, extend this file. **Tests > docs for invariants because they fail loud.**

### E2E — `tests/e2e-app/e2e/*` + `examples/starter-workspace/e2e/*`

Playwright. Two suites run as part of `pnpm ready`:

- **`e2e-app`** (20 specs / ~106 tests) — route-per-scenario test harness. Visual smoke (six Shell regions + ≥4 separators on the default composition route), DockSurface replace flows, icons + panel headers, default + async context menus, theme/mode/style composition (every axis combination), AddToolMenu + composed tool-catalog flows, story-switcher + versioned-storage corruption recovery + v1→v2 migrator, empty-panel chooser, mixed dockview+traditional substrates, plus the IDE-Style Behavior Primitives (active-view, toast, dialog, tooltip, region-toggle, disclosure, reveal mount policies) and the tooltip↔keybinding Esc interaction proof. Canonical feature canary — comprehensive coverage of every primitive seam.
- **`starter-workspace`** (7 tests) — proves the minimal copy point boots, paints the canonical appearance classes (`.shell-theme-default.shell-mode-dark.shell-style-voyager`), renders the Welcome tool inside DockSurface, adds a runtime Notes panel via `addDockPanel`, toggles `.shell-mode-dark` → `.shell-mode-light`, pushes a toast through the `<Toaster>` outlet (Phase 1.4), and surfaces a tooltip on focus via the Inspector refresh action (Phase 1.6). Smaller surface; protects the starter contract from regressions.

Both run against freshly built apps (each has a `pree2e` hook that ensures `shell-system/dist/` is up to date).

`e2e-app` is the canonical feature canary (test infrastructure, not a demo); `starter-workspace` is the copyable minimal-consumer scaffold. Don't gut the harness for the starter, and don't bloat the starter to match the harness.

## How to run

| Command | Scope |
|---|---|
| `pnpm test` | All vitest suites (everything except e2e) |
| `pnpm test:watch` | Vitest in watch mode |
| `pnpm exec vitest run tests/foo.test.ts` | Single suite (the `pnpm test -- foo` form does not filter — it runs the full suite) |
| `pnpm --filter e2e-app e2e` | Playwright e2e (harness — 12 specs) |
| `pnpm --filter e2e-app e2e:ui` | Playwright UI mode (headed, debuggable) |
| `pnpm --filter starter-workspace e2e` | Playwright e2e (starter — 5 specs) |
| `pnpm ready` | The full canonical gate — required before commit |

## How to add tests for…

- **A new primitive:** unit test in `tests/<primitive>.test.tsx`, plus an entry in the `expectedExports` list inside `tests/architecture-invariants.test.ts` so the doc-symmetry check picks it up. Plus a route + e2e in `tests/e2e-app/` if it has visible structure worth proving (one route per scenario; add the spec to `tests/e2e-app/e2e/`).
- **A new architectural rule:** extend `tests/architecture-invariants.test.ts`. Add a focused `it()` block; reuse the `listFiles` helper for directory walks; prefer regex-on-file-content over AST work for invariants that don't need deep parsing.
- **A new CSS-output contract:** extend `tests/css-exports.test.ts`. Add a `PATH_CONSTANT` at the top, include it in `beforeAll` artifacts, write a focused `it()`.
- **A new visual contract:** add to `tests/e2e-app/e2e/` (and grow the corresponding `tests/e2e-app/src/routes/*.tsx` route with the minimum library surface the spec asserts on).
