**Status:** 2026-05 heavy refactor in progress through Phase 7. Public CSS API rewritten around `foundation.css` and `components.css`; theme × mode selectors are same-element compound (`.shell-theme-X.shell-mode-Y`); every axis carries an explicit class (no implicit dark, no classless Voyager); each style file is now a self-contained component-style contract via build-time `voyager.json` source merge. README + ROADMAP + this handoff updated. ARCHITECTURE.md update is the remaining doc work (its own follow-up); Phase 8 verification (full pipeline + stale-CSS sweep + codex scan) still to run.
**Last updated:** 2026-05-14

## Goal

`shell-system` is a UI-lib-free React component library for IDE-style application shells. Six primitives (`Shell`, `Panel`, `Toolbar`, `Splitter`, `SplitSurface`, `DockSurface`), three orthogonal theming axes (Style × Theme × Mode) compiled by Style Dictionary, three orthogonal seam systems (tool catalog, modes, persistence), three Vite-based example apps that exercise every seam. Dual ESM+CJS, strict TypeScript + 2026 lint stack, co-located CSS, generated tokens.

## Where things stand

### Library — `/Users/ryanpederson/Cosmos/shell-system/`

- `package.json` — v0.1.0, `private: true`, `UNLICENSED`. Peer: react `^18 || ^19`. Runtime deps: `dockview-react@^6.2.2` · `react-resizable-layout@^0.7.3` · `react-resizable-panels@^4.11.1`. Exports: `.`, `./foundation.css`, `./components.css`, `./dockview-theme.css`, `./themes/{default-dark,default-light,ocean-dark,ocean-light}.css`, `./styles/{voyager,nautilus,meadow,observatory,lantern}.css`. Removed legacy CSS export aliases stay covered by tests.
- `src/` — six primitive folders, plus `tool-catalog/` (registry + ToolHost + AddToolMenu — demoted to plain buttons + named `<section>` groups, no `role="menu"`), `persistence/`, `internal/` (cx, Slot, useSplitter), `tokens/` (generated CSS — never hand-edit), `types/`.
- `src/shell/shell.tsx` — six region components now accept `as?: ShellRegionElement` (narrow union: `'header' | 'aside' | 'main' | 'footer' | 'section' | 'div'`) for nested-shell scenarios. Defaults stay semantic.
- `tokens/` — JSON SSOT. Restructured in the 2026-05 refactor.
  - `foundation.json` — raw scales only: `space-*`, `font-*`, `leading-*`, motion (`dur-*`, `ease`), z-indices, `radius-pill`; component-style tokens live in `styles/voyager.json`.
  - `color-aliases.json` — `*-color` aliases (`hsl(var(--shell-*))`) re-emitted at every theme×mode scope per the cascade fix (W3C CSS Custom Properties Level 1 § computed-value-time substitution).
  - `styles/voyager.json` — **full baseline component-style contract**: radii, `pad-*`, `size-*`, `text-*`, `weight-*`, `letter-spacing-*`, `divider-size`, `opacity-*`. Voyager is no longer a no-op identity — it declares the complete style surface.
  - `styles/{nautilus,meadow,observatory,lantern}.json` — overrides on top of voyager. Each one's generated CSS file carries the full component-style surface because the build sources `[foundation.json, voyager.json, <style>.json]` and last-source-wins.
  - `themes/{default,ocean}/{dark,light}.json` — palette only, no geometry.
- `scripts/build-tokens.mjs` — Style Dictionary driver. Pre-build clean step (`rmSync` of `src/tokens/foundation.css`, `src/tokens/themes/`, `src/tokens/styles/`, plus defensive legacy paths) wipes generated CSS before each run. `BUILDS` table emits 10 files: `foundation.css` at `:root`, four theme×mode files at `.shell-theme-X.shell-mode-Y`, five style files at `.shell-style-X`. Non-Voyager style builds source `voyager.json` alongside their own JSON; the filter (`endsWith('styles/voyager.json') || endsWith('styles/<name>.json')`) keeps the merged output self-contained. The `src/tokens/dockview-theme.css` hand-authored bridge file lives at the directory root and is NOT touched by the clean step.
- `eslint.config.js` — flat config, ESLint v10. `strictTypeChecked` + `stylisticTypeChecked` + React + react-hooks + react-compiler. Covers `examples/**` with a scoped `disableTypeChecked` override for `e2e/**` + `playwright.config.ts` (those files aren't in each example's tsconfig `include`).
- `biome.json` — v2.4.15. `useSemanticElements` / `useAriaPropsForRole` / `useAriaPropsSupportedByRole` / `useFocusableInteractive` scoped to resize-handle files only (was global disable). `useKeyWithClickEvents` re-enabled globally.
- `tests/` — 25 files, 231 tests.
  - `tests/architecture-invariants.test.ts` (6 tests) — public-export contract + **two new content-invariant tests** that lock style/theme separation. Style JSONs may not declare color tokens or `radius-pill`; theme JSONs may not declare geometry/typography tokens. Uses a local `readdirSync` helper (workspace runs Node 20 — fs.globSync unavailable).
  - `tests/cascade-invariant.test.ts` (12 tests) — CSS-text guard that every theme/mode scope re-emits the `*-color` aliases.
  - `tests/style-tokens.test.ts` (13 tests) — per-style assertions for all 5; counter-style invariant narrowed to axis-defining tokens (radius-input, size-header, size-toolbar, pad-toolbar-item); dead-override loop exempts Voyager (it IS the source of baseline values).
  - `tests/css-exports.test.ts` (12 tests) — per-style emission + exports map; asserts old manhattan.css/soho.css export paths are gone.
  - `tests/shell.test.tsx` (24 tests) — landmark defaults + new `as` opt-out test.
  - `tests/add-tool-menu.test.tsx` (6 tests) — uses `within(menu).getAllByRole('button' | 'region')` after the role demote.
- `dist/` — gitignored. After build: ESM/CJS/DTS sizes carried over from prior session (re-measure on Phase 8). CSS output is now 11 files: `foundation.css`, `components.css`, `dockview-theme.css`, 4× `themes/{default-dark,default-light,ocean-dark,ocean-light}.css`, 5× `styles/{voyager,nautilus,meadow,observatory,lantern}.css`. Legacy CSS files are gone (`clean: true` in tsup wipes `dist/` before each build).
- `README.md` — refreshed for 5-style matrix + new theme file naming. Style intent matrix is the full 2×2 + balanced center, no future placeholders.
- `ARCHITECTURE.md` — §3.4 "Where to apply appearance classes" (Shell-root canonical, `<html>` is SSR exception), §3.4 "Selector cost at N axes", §3.6 Shell.as escape hatch, §2 CSS file tree expanded.
- `ROADMAP.md` — created in PR 2 (commit `7819016`); style-axis breadth note rewritten in commit `e0975bf` to talk about token-coverage breadth (which primitives could move into style-axis control later) rather than "third style coming".

### Examples — `examples/{ide-demo,story-workspace,db-explorer}/`

- All three Vite apps build clean and are now in lint + format scope.
- ide-demo `appearance.ts`: `AppearanceStyle = 'voyager' | 'nautilus' | 'meadow' | 'observatory' | 'lantern'`. Voyager's option has required `className: 'shell-style-voyager'` so the explicit baseline class is exercised in the demo, not bypassed.
- ide-demo e2e: 27 tests (was 18).
  - 4 smoke + 5 style smokes (one per style) + 4 tool-catalog + 3 themes + 5 style measurement blocks + 1 counter-direction + 1 triple-axis composition + 4 misc.
  - Voyager test asserts `.shell-style-voyager` provides the full baseline style surface, then strips and reapplies it to prove the demo cannot fall back to an implicit style baseline.
- Vite servers pinned at `127.0.0.1` with `strictPort: true` (5183 / 5184 / 5185).

### Commit chain this session (master, atop `13146a7`)

```
e0975bf  Lock the 5-style matrix: Voyager / Nautilus / Meadow / Observatory / Lantern
7819016  Token cleanup: symmetric theme×mode naming + Manhattan/SoHo scale coupling
446b351  Address 2026-05 review: contract fixes, a11y, lint scope, cascade test
```

Three commits, all green, no fix-list. Branch is 10 commits ahead of `origin/master` (the 3 above + 7 from prior sessions).

### Working tree

Two uncommitted items, both intentional / pre-existing:

- `ARCHITECTURE.md` + `README.md` — small doc-staleness tweaks made during this handoff prep (removed "future styles fill the unclaimed quadrants" placeholder text now that all 5 quadrants are filled; tightened the `tokens/` directory listing). Either fold into the next commit, or commit standalone as "Docs: refresh after 5-style matrix" — both are fine.
- `handoff.prior-session.md` — pre-existing untracked file from before this session chain. Can be removed (`git rm handoff.prior-session.md` once you've extracted anything useful) or committed as-is.

## Resume instructions

For a fresh-context agent picking up this repo mid-refactor:

1. **Verify checkout.** `cd /Users/ryanpederson/Cosmos/shell-system && git status && git log --oneline -6`. The 2026-05 refactor branch should show staged/unstaged Phase 1–7 work; if it's already squashed and on `master`, `pnpm install` to relink the workspace.
2. **Finish Phase 7 docs.** ARCHITECTURE.md still needs three sections updated (§2 CSS entry-points list, §3.4 Theming axes, §6 Extension cheat-sheet) — see Phase 7 in `/Users/ryanpederson/.claude/plans/iridescent-weaving-rainbow.md` for the exact surgery. README.md, ROADMAP.md, and this handoff are already done.
3. **Run Phase 8 verification.** The full pipeline should be green:
   ```
   pnpm clean
   pnpm tokens                          # regenerate src/tokens/**/*.css from JSON
   pnpm typecheck                       # lib
   pnpm --filter ide-demo typecheck     # demo
   pnpm lint                            # 0 errors expected
   pnpm check                           # Biome
   pnpm format:check
   pnpm test                            # vitest
   pnpm build                           # tsup — emits dist/foundation.css, dist/components.css, dist/themes/*.css, dist/styles/*.css, dist/dockview-theme.css
   pnpm --filter ide-demo build
   pnpm --filter ide-demo e2e
   ```
4. **Stale-CSS sweep — must print nothing:**
   ```sh
   find src/tokens dist -type f \( \
     -name 'tokens.css' -o \
     -name 'styles.css' -o \
     -name 'light.css' -o \
     -name 'ocean.css' -o \
     -name 'manhattan.css' -o \
     -name 'soho.css' \
   \) -print
   ```
   If anything prints, the build's `rmSync` clean step or `tsup`'s `clean: true` missed a path — fix before declaring green.
5. **Visual sanity (optional).** `pnpm --filter ide-demo dev` → http://127.0.0.1:5183/. Cycle through every (theme × mode × style) cell — surfaces should recolor and density/radius should shift. Inspect the Shell root in DevTools: all three of `shell-theme-*`, `shell-mode-*`, `shell-style-*` must be on the same element in every combination.
6. **Pick the next workstream once Phase 8 is green.** ROADMAP.md candidates:
   - **Black Dockview strip** — orthogonal to all the recent style work. Needs `--dv-* → --shell-*` mapping extension in `src/tokens/dockview-theme.css` to cover dock header/tab surfaces, or a custom theme class passed to Dockview.
   - **Component-semantic color tokens** (`panel-bg`, `panel-header-bg`, `panel-body-bg`). Cross-cuts the theme axis; re-opens the `*-color` cascade pattern.
   - **Style axis token-coverage breadth** — splitter handle thickness, panel body padding, tab geometry, motion durations could move into style-axis control. ROADMAP.md captures the inventory.
   - **Delete the deprecated `pad-2xs..xl` aliases** from `tokens/styles/voyager.json` if a usage sweep confirms they're unreferenced (Phase 1 relocated them as a follow-up).
   - **Add a third theme** (brass / moss / parchment / celestial) using the existing `tokens/themes/<name>/{dark,light}.json` pattern + cascade rule (`color-aliases.json` + `outputReferences: true`).
   - **Publish to npm.** Pre-reqs in ROADMAP.md.

## Decisions awaiting user

- **ARCHITECTURE.md update.** Reserved for a follow-up step (not done in this Phase 7 doc pass). Three sections need surgery — see resume step 2.
- **Codex / reviewer scan.** Phase 8 plan calls for the standard verification gate; running a codex-style review pass over the refactor is optional but recommended before merge.
- **`handoff.prior-session.md`** — pre-existing untracked file, frozen snapshot of an earlier session. Do not edit. Remove or keep as-is at the user's discretion.

## Friction / lessons

These hurt during the session and would hurt again if the next agent doesn't know them. Saved as memory entries in `~/.claude/projects/-Users-ryanpederson-Cosmos-shell-system/memory/` for future sessions; surfacing here for in-context reading too.

- **Workspace runs Node 20**, despite `@types/node@^22` in devDependencies. Don't use `fs.globSync` or other Node 22+ runtime APIs — code will typecheck clean and fail at execution. The invariant test uses a local `readdirSync`-based `listFiles` helper instead.
- **`getComputedStyle().letterSpacing` returns px even when the CSS source is em.** A `parseEm` helper that just strips `em` will return wrong numbers. Assert em values in unit tests against the generated CSS text (vitest), not in Playwright. The `panelHeaderLetterSpacing` field was deleted from `measureChrome` because of this.
- **Explicit-baseline classes need absence-and-reapply tests.** Voyager's e2e test must prove the class supplies the baseline style variables and that removing it removes that style surface. Do not compare class-applied measurements to themselves.
- **CSS Variable Cascade fix** is load-bearing — the `*-color` aliases (e.g. `--shell-bg-2-color: hsl(var(--shell-bg-2))`) re-emit at every theme×mode scope because custom-property `var()` substitution happens at computed-value time, and inheritance copies the substituted value. Without re-emission, a Shell-root descendant overridden with a different theme×mode class would inherit baked colors from the ancestor scope. `tests/cascade-invariant.test.ts` (CSS-text) guards this and now covers four scopes (default-dark joins now that it lives at `.shell-theme-default.shell-mode-dark` rather than `:root`). **Do not remove `color-aliases.json` from any theme×mode build** without re-checking that test.
- **Voyager is not an identity transform** under the 2026-05 contract — it now declares the full component-style baseline (radii, sizes, paddings, text scale, weights, tracking, opacity, divider thickness). Tests that strip `.shell-style-voyager` should expect style variables to disappear while theme+mode variables remain.
- **`src/tokens/themes/` and `src/tokens/styles/` are generated-only.** The `scripts/build-tokens.mjs` pre-build clean step wipes them entirely. Anything hand-authored there will be lost on the next `pnpm tokens`. The only hand-authored CSS in `src/tokens/` is `dockview-theme.css`, which lives at the directory root and is NOT touched by the clean step.
- **The `radius-pill: 9999px` token** lives in `tokens/foundation.json`, NOT in any style file. The content-invariant test in `tests/architecture-invariants.test.ts` explicitly forbids `radius-pill` from style JSONs because pill is a primitive shape, not a style-axis decision.
- **Style files may not declare color tokens; theme files may not declare geometry tokens.** Two invariant tests in `tests/architecture-invariants.test.ts` enforce this at the JSON layer before generated CSS. Adding `bg-*`, `fg-*`, `accent`, `border`, `ring`, `tab-group`, `status-`, or `tone-` to any style JSON fails the gate; adding `radius-*`, `size-*`, `pad-*`, `space-*`, `text-*`, `weight-*`, `letter-spacing-*`, `divider-*`, `opacity-*`, `dur-*`, `ease`, or `leading-` to any theme JSON fails symmetrically.
- **Dead-override invariant** in `tests/style-tokens.test.ts` catches lazy style files — a style declaring a token at its baseline value (e.g., Lantern's first draft had `pad-toolbar-item: {space-6}` which equals baseline) fails the test. Voyager is exempt because it IS the baseline source. If intent ("use the baseline because it's already correct") needs to be visible, put it in the `_design-intent` comment.
- **Counter-style overlap test** is narrowed to axis-defining tokens only (`radius-input`, `size-header`, `size-toolbar`, `pad-toolbar-item`). Two styles can reasonably share incidental values like `weight-header: 600` (Nautilus + Observatory are both "precise"). The strict-pairwise version of this test would fail on harmless overlap.
- **AddToolMenu is a button list, not a keyboard menu.** No `role="menu"`, no roving focus, no Escape handling. The JSDoc states this explicitly. For keyboard-rich menus, consumers build their own from `registry.listTools()`.
- **Shell.as escape hatch** — `<Shell.Center as="div">` opts out of `<main>`. Use for nested shells, embedded previews, test fixtures. Defaults stay semantic.
- **`STYLE_BUILDS` is data-driven.** To add a sixth style: append `[name, intent]` to the array in `scripts/build-tokens.mjs`, create `tokens/styles/<name>.json`, run `pnpm tokens`, add a CSS export entry to `package.json` + `tsup.config.ts`, add measurement block to `examples/ide-demo/e2e/styles.spec.ts`, add a smoke loop entry (the existing `for` loop in `smoke.spec.ts` covers it automatically), add to `examples/ide-demo/src/appearance.ts`.

## Status snapshot

```
project_root: /Users/ryanpederson/Cosmos/shell-system
branch: master
overall_state: phase_7_partial — README + ROADMAP + handoff updated; ARCHITECTURE.md pending; Phase 8 verification pending

# Library
primitives_dir: src/{shell,panel,toolbar,splitter,split-surface,dock-surface}
tool_catalog_dir: src/tool-catalog
internal_dir: src/internal (not exported)
tokens_source: tokens/*.json (SSOT) — foundation.json + color-aliases.json + styles/*.json + themes/<name>/<mode>.json
tokens_generated: src/tokens/**/*.css (do not hand-edit; pre-build clean step wipes themes/ and styles/ on every pnpm tokens)
tests_dir: tests
build_artifacts: dist/ (gitignored) — foundation.css + components.css + dockview-theme.css + 4× themes/<theme>-<mode>.css + 5× styles/<style>.css (11 CSS files)

# Style axis (5 styles in a 2×2 + balanced matrix)
style_voyager: balanced baseline — full component-style contract; not a no-op identity under the 2026-05 contract
style_nautilus: sharp + dense (instrument-panel)
style_meadow: soft + airy (calm; counter to Nautilus)
style_observatory: sharp + airy (scientific; widest label tracking)
style_lantern: soft + dense (warm-workbench; 2px dividers; counter to Observatory)

# Theme + mode axes
theme_axis_built: default, ocean
mode_axis_built: dark, light (both explicit — no implicit baseline)
theme_files_layout: themes/{default-dark,default-light,ocean-dark,ocean-light}.css at .shell-theme-X.shell-mode-Y (same-element compound)
class_contract: all three of shell-theme-*, shell-mode-*, shell-style-* live on the same element (Shell root by default; <html> for SSR)

# Demo (ide-demo)
demo_dir: examples/ide-demo
demo_appearance_module: examples/ide-demo/src/appearance.ts (every axis has explicit className)
demo_dev_url: http://127.0.0.1:5183
demo_e2e_files: 4 (smoke + tool-catalog + themes + styles)

# Lint stack (2026)
eslint_version: 10.3.0
eslint_status: 0 errors, 36 intentional warnings (adapter seams)
biome_version: 2.4.15
biome_status: 112 files clean
a11y_overrides_scoped_to: src/{shell,splitter,split-surface}/** + src/toolbar/toolbar.tsx
examples_scope: in (with e2e/playwright.config.ts under disableTypeChecked override)

# Scripts
typecheck: pnpm typecheck
lint: pnpm lint
format: pnpm format
check: pnpm check
test: pnpm test
build: pnpm build
tokens: pnpm tokens

# Invariants (mechanical contracts)
style_theme_content_contract: tests/architecture-invariants.test.ts
cascade_emission: tests/cascade-invariant.test.ts
dead_override: tests/style-tokens.test.ts (Voyager exempt)
counter_style_axis_tokens: radius-input, size-header, size-toolbar, pad-toolbar-item
public_exports: tests/css-exports.test.ts

# Decisions / open work
fix_list: ARCHITECTURE.md update (§2 file tree, §3.4 theming axes, §6 extension cheat-sheet) · Phase 8 verification (full pipeline + stale-CSS sweep)
untracked: handoff.prior-session.md (pre-existing, frozen — do not edit)
deferred: delete deprecated pad-2xs..xl aliases · black Dockview strip · component-semantic color tokens · style-axis token-coverage breadth · third theme (brass/moss/parchment/celestial) · publish-to-npm

# External versions
react: ^18 || ^19 (peer; dev 19.2.6)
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
eslint-plugin-react-compiler: 19.1.0-rc.2 (pinned RC for React 19)
@biomejs/biome: ^2.4.15
style-dictionary: ^5.4.0
node_runtime: 20 (NOT 22 — @types/node@^22 is just the type surface)

# Memory entries written this session
- feedback_polymorphic_as_typing.md (PR 1 era)
- feedback_jsdom_css_variables.md (PR 1 era)
- feedback_component_test_queries.md (PR 1 era)
- feedback_lint_scope_tsconfig.md (PR 1 era)
- feedback_pr_scope_split.md (PR 1/PR 2 split)
- feedback_computed_style_units.md (5-style era)
- feedback_explicit_baseline_class.md (5-style era)
- feedback_node_version_vs_types.md (5-style era)
```
