**Status:** Ship-ready. Strict 2026 lint stack in place, theme + style + mode axes all real, 206/206 vitest + 18/18 Playwright e2e green. No outstanding fix-list — next work is feature-direction, not cleanup.
**Last updated:** 2026-05-13

## Goal

`shell-system` is a React component library for IDE-style application shells: six primitives (`Shell`, `Panel`, `Toolbar`, `Splitter`, `SplitSurface`, `DockSurface`) plus three orthogonal theming axes (Style × Theme × Mode), three orthogonal seam systems (tool catalog, modes, persistence), and three Vite-based example apps that exercise the full surface. UI-lib-free, dual ESM+CJS, strict TypeScript, co-located CSS, generated tokens via Style Dictionary.

## Where things stand

### Library — `/Users/ryanpederson/Cosmos/shell-system/`

- `package.json` — v0.1.0, `private: true`, license `UNLICENSED`. Peer: react `^18 || ^19`. Runtime deps: `dockview-react@^6.2.2` · `react-resizable-layout@^0.7.3` · `react-resizable-panels@^4.11.1`. Exports: `.`, `./styles.css`, `./tokens.css`, `./light.css`, `./dockview-theme.css`, `./themes/{ocean,ocean-light}.css`, `./styles/{manhattan,soho}.css`.
- `src/` — six primitive folders (`shell/`, `panel/`, `toolbar/`, `splitter/`, `split-surface/`, `dock-surface/`), plus `tool-catalog/` (registry + ToolHost + AddToolMenu + savable configs), `persistence/` (`useLocalStorageLayout`), `internal/` (cx, Slot with preventDefault gate, useSplitter), `tokens/` (generated CSS — never hand-edit), `types/`.
- `tokens/` — JSON source-of-truth. `base.json` (spacing/size/pad/text/dur — now includes 7 new style-axis tokens: weight-header, weight-label, letter-spacing-header/label, opacity-muted/disabled, divider-size), `color-base.json` (color/tone aliases), `styles/{default,manhattan,soho}.json`, `themes/{default,ocean}/{dark,light}.json`.
- `scripts/build-tokens.mjs` — Style Dictionary driver. 6 BUILDS entries. Theme builds include `color-base.json` with `outputReferences: true` so `*-color` aliases re-emit per scope (the cascade fix from commit 2d2ca84).
- `scripts/ensure-shell-built.mjs` — mtime check + `wx` lockfile + 30s poll. Example `pre*` scripts call this to avoid the parallel `tsup --clean` race.
- `eslint.config.js` — flat config, ESLint v10. `strictTypeChecked` + `stylisticTypeChecked` + React + react-hooks + react-compiler + projectService type-aware. Intentional adapter-seam patterns kept as warnings.
- `biome.json` — Biome v2.4.15. Formatter (2-space, single quotes, 100-char) + complementary lint. Rules ESLint owns are disabled here. Test override for `noPositiveTabindex` / `noNoninteractiveTabindex`.
- `tsconfig.json` — strict + `noUncheckedIndexedAccess` + `verbatimModuleSyntax` + path alias `@/* → src/*`. Includes `src` + `tests`.
- `tsup.config.ts` — ESM+CJS+DTS. `onSuccess` copies tokens CSS and concatenates primitive CSS into `dist/styles.css`. Includes all 7 distributable CSS subpaths.
- `tests/` — 24 files, 206 tests. New since prior handoff: `tests/style-tokens.test.ts` (style-axis sanity + dead-override invariant).
- `dist/` — gitignored. After build: ESM 45.62 KB · CJS 48.69 KB · DTS 47.20 KB · 9 CSS files.
- `README.md` — refreshed theming section with 3-axis definitions, style intent matrix (sharp/soft × dense/airy with Manhattan + SoHo placed and Tokyo/Brooklyn left empty), full add-a-new-style recipe.
- `ARCHITECTURE.md` — integration contract; not touched this session.

### Examples — `examples/{ide-demo,story-workspace,db-explorer}/`

- All three Vite apps build clean. ide-demo has the full appearance refactor: typed axes in `src/appearance.ts`, data-driven `AppearanceControls.tsx`, classes applied to `<Shell>` root via `className`/`data-theme`/`data-style`/`data-mode` (not `<html>`).
- ide-demo e2e: 18/18 passing (4 smoke + 4 tool-catalog + 2 themes + 2 styles + 1 manhattan + 1 ocean + 1 light + 1 SoHo + 2 modes/picker — `examples/ide-demo/e2e/`).
- Vite servers fixed to `host: '127.0.0.1'` + `strictPort: true` in all three (was: localhost/IPv6 mismatch with Playwright).

### Commit chain (this session, master)

```
346c889 Adopt 2026 React/TS lint stack: strict ESLint + Biome v2
e6ff2a0 Make the Style axis a real shadcn-like preset system (Manhattan + SoHo)
f0a41e3 Refactor ide-demo appearance into a single shell-wide axis
2d2ca84 Fix theme cascade + panel surface tokens + example token misuse
b9c7089 Polish: Slot preventDefault, shell semantic landmarks, memoize merges
2a0215a Repo polish: build race, host mismatch, lint gate, 0.1.0
```

Six commits, all green, no pending fix-list.

### Working tree

Two pre-existing entries from before this session, intentionally not staged in any of the six commits above:
- `handoff.md` — deleted at session start; THIS file is its replacement.
- `handoff.prior-session.md` — untracked; archived prior handoff from before the tool-catalog / Style-axis / 2026-lint work.

If you want a totally clean tree, `git rm handoff.prior-session.md` once you've extracted anything useful, or commit it as-is.

## Resume instructions

For a fresh-context agent picking up this repo:

1. **Verify checkout.** `cd /Users/ryanpederson/Cosmos/shell-system && git log --oneline -6` — top commit must be `346c889`. `pnpm install` to relink the workspace (ide-demo, story-workspace, db-explorer all use `workspace:*`).
2. **Run the full gate.** Should all be clean:
   ```
   pnpm typecheck
   pnpm lint                          # 0 errors, 16 intentional warnings
   pnpm check                         # Biome
   pnpm format:check
   pnpm test                          # 206/206
   pnpm build                         # ESM 45.62 KB / CJS 48.69 KB / DTS 47.20 KB
   pnpm --filter ide-demo typecheck
   pnpm --filter ide-demo build
   pnpm --filter ide-demo e2e         # 18/18
   ```
3. **Visual sanity (optional).** `pnpm --filter ide-demo dev` → `http://127.0.0.1:5183/` → toggle Theme / Style / Mode segments in the top toolbar. SoHo softens corners and grows padding; Manhattan sharpens corners and tightens chrome. Ocean swaps the palette. Light flips luminance.
4. **Pick the next workstream.** No fix-list outstanding. Candidates the user has discussed but not yet scheduled:
   - **Component-semantic color tokens** (`panel-bg`, `panel-header-bg`, `panel-body-bg`). Deferred from the Style-axis plan because it cross-cuts the theme axis and would re-open the `*-color` cascade pattern. Worth its own Plan-mode session.
   - **Add a third style** (Tokyo = dense + soft, or Brooklyn = airy + sharp). README has the recipe; mechanical from there.
   - **Publish to npm.** Currently `private: true` and `UNLICENSED`. Would need: pick a license, scope the name, semver discipline, `publishConfig.access`, release flow.
   - **Address the 16 lint warnings.** All are `no-explicit-any` / `no-unsafe-*` at intentional adapter seams (Slot's polymorphic merge, DockSurface tool adapter, generic ToolRegistry). Cleanup is possible but invasive — each replacement of `any → unknown` requires `as` assertions at consumer boundaries.
5. **Plan-mode artifact.** `/Users/ryanpederson/.claude/plans/optimized-dreaming-gadget.md` — the approved + executed plan for the Style-axis refactor. Now historical reference; do not delete unless cleaning up.

## Decisions awaiting user

None outstanding. The session ended with everything the user asked for shipped and verified. Possible next-decision-points (not blocking):

- **Strict lint warnings** — keep at 16 warnings (intentional adapter seams) or invest in a refactor pass to eliminate them? Recommend: keep. The warnings are visible and informative; eliminating them weakens type safety at the seams where `unknown` would force unchecked `as` casts at every consumer call site.
- **Tokyo/Brooklyn** — ship a third style now (proves the documented recipe works) or wait for an actual need? Recommend: wait. Two styles already prove the system; a third without a concrete use case is theme sprawl.
- **Publish v0.1.0** — make the package public, or keep workspace-internal? Recommend: keep internal until there's a second consumer. The README's `Status: Internal workspace library` line is honest.

## Friction / lessons

These hurt during the session and would hurt again if the next agent doesn't know them:

- **CSS custom-property cascade gotcha** — `--shell-bg-N-color: hsl(var(--shell-bg-N))` aliases bake at the *definition* site, not the use site, despite what the CSS Variables spec suggests. Diagnostic: when a theme class is applied to a non-root element, `getComputedStyle(child).getPropertyValue('--shell-bg-2-color')` returns the root-scope-resolved string, not the child-scope one. Fix lives in `scripts/build-tokens.mjs`: every theme build includes `tokens/color-base.json` with `outputReferences: true`, so the `*-color` aliases re-emit at every theme scope. Do not remove `color-base.json` from a theme build without re-testing the split-across-ancestors case (`examples/ide-demo/e2e/themes.spec.ts:77` covers it).
- **Theme classes live on `<Shell>` root, not `<html>`** — the ide-demo applies appearance classes to the Shell root div via React state. Playwright tests that probe themed variables must attach the probe element *inside* `.shell` (see `examples/ide-demo/e2e/styles.spec.ts:83-103`). Attaching to `document.body` reads the unthemed baseline.
- **Biome's `noNonNullAssertion` autofix is destructive** — when it converts `as HTMLElement` to `!`, the resulting `Element!` type loses the `.style` / `.focus()` access path. Fix forward with `querySelector<HTMLElement>(...)` generic. Documented as fixed in commit 346c889.
- **Biome's `useSemanticElements` a11y rule fires on `role="separator"` for resize edges** — that's the W3C-recommended ARIA pattern; `<hr>` (Biome's suggestion) is not interactive. Globally disabled in `biome.json`. Same for `useAriaPropsForRole` (wants slider props on the separator) and `useAriaPropsSupportedByRole`.
- **The example build race** — every example's `pre*` script invoking `pnpm --filter shell-system build` in parallel would race on `tsup --clean`. `scripts/ensure-shell-built.mjs` is the lock. Do not remove without restoring serialization some other way.
- **`react-compiler/react-compiler` is at `19.1.0-rc.2`** — release candidate, only version available for React 19 as of 2026-05. Pinned exactly in `package.json` (no `^`). Upgrade when stable.
- **The `*-color` cascade requires `outputReferences: true`** on every Style Dictionary build that emits color aliases. Without it, `--shell-bg-2-color` is emitted with the resolved hsl(...) string instead of the `hsl(var(--shell-bg-2))` reference, breaking the per-scope re-evaluation.
- **Three Vite servers, three ports** — 5183 (ide-demo), 5184 (story-workspace), 5185 (db-explorer). Each pinned via `host: '127.0.0.1'` + `strictPort: true` so Playwright's `webServer.url` agrees with where Vite actually binds.
- **Dead-override invariant in `tests/style-tokens.test.ts`** — a style overriding a token to its baseline value (e.g. Manhattan setting `radius-surface: 0` when default is already `0`) fails the test. This caught one such case during the refactor. If you add a style that "explicitly" carries a baseline value for documentation purposes, the test will yell — put the rationale in the `_design-intent` comment instead.

## Status snapshot

```
project_root: /Users/ryanpederson/Cosmos/shell-system
branch: master
HEAD: 346c889
overall_state: ship_ready_no_fixlist

# Library
public_api_barrel: src/index.ts
primitives_dir: src/{shell,panel,toolbar,splitter,split-surface,dock-surface}
internal_dir: src/internal (not exported)
tool_catalog_dir: src/tool-catalog
tokens_source: tokens/*.json (SSOT)
tokens_generated: src/tokens/**/*.css (do not hand-edit)
tests_dir: tests
test_count: 206 / 24 files
build_artifacts: dist/ (gitignored) — ESM 45.62 KB / CJS 48.69 KB / DTS 47.20 KB / 9 CSS files

# Themes / Modes
theme_axis_built: default, ocean
mode_axis_built: dark (baseline), light
style_axis_built: default, manhattan (sharp+dense), soho (soft+airy)
style_axis_future: Tokyo (dense+soft), Brooklyn (sharp+airy) — recipe in README

# Demo (ide-demo)
demo_dir: examples/ide-demo
demo_appearance_module: examples/ide-demo/src/appearance.ts
demo_controls_component: examples/ide-demo/src/AppearanceControls.tsx
demo_dev_url: http://127.0.0.1:5183
demo_e2e_files: 4 (smoke + tool-catalog + themes + styles)
demo_e2e_count: 18 / 18 passing

# Lint stack (2026)
eslint_version: 10.3.0
eslint_config: eslint.config.js (flat, type-aware via projectService)
eslint_preset: strictTypeChecked + stylisticTypeChecked + react + react-hooks + react-compiler
eslint_status: 0 errors, 16 intentional warnings (adapter seams)
biome_version: 2.4.15
biome_config: biome.json
biome_status: 62 files clean

# Scripts
typecheck: pnpm typecheck
lint: pnpm lint                      # ESLint, strict type-aware
format: pnpm format                  # Biome write
format_check: pnpm format:check
check: pnpm check                    # Biome lint + format check
check_fix: pnpm check:fix            # Biome lint + format write
test: pnpm test                      # vitest
build: pnpm build                    # tsup + token regeneration

# Decisions / open work
fix_list: (none)
deferred: component-semantic color tokens (panel-bg/panel-header-bg/panel-body-bg); Tokyo/Brooklyn styles; publish-to-npm
plan_artifact: /Users/ryanpederson/.claude/plans/optimized-dreaming-gadget.md (executed, historical)

# Working tree (intentional)
handoff_md: this file (current session)
handoff_prior: handoff.prior-session.md (untracked, archived pre-session)

# External versions
react: ^18 || ^19 (peer; installed dev 19.2.6)
dockview-react: ^6.2.2
react-resizable-layout: ^0.7.3
react-resizable-panels: ^4.11.1
tsup: ^8.5.1
vitest: ^3.2.0
typescript: ^5.7.0
vite: ^6.0.0 (examples)
playwright: ^1.60.0 (examples)
eslint: ^10.3.0
typescript-eslint: ^8.59.3
eslint-plugin-react-compiler: 19.1.0-rc.2 (pinned)
@biomejs/biome: ^2.4.15

# Friction shortcuts
cascade_gotcha: outputReferences=true + color-base.json in every theme build
biome_a11y_disabled: useSemanticElements, useAriaPropsForRole, useAriaPropsSupportedByRole, useFocusableInteractive (W3C role="separator" pattern)
example_build_race_fix: scripts/ensure-shell-built.mjs (mtime + wx lockfile)
```
