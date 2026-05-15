**Status:** 2026-05 design-system refactor shipped and pushed (`6b0a087`, master). Every appearance axis is explicit, the foundation/style content split is real, the dockview-react black-strip is fixed, and the public CSS API is reshaped (`foundation.css` + `components.css` replace `tokens.css` + `styles.css`; `themes/<theme>-<mode>.css` use same-element compound selectors). All medium + low review findings landed in the same commit. New public helpers: `makePanelSpecFromToolPick` and `addDockPanel`. Working tree clean.
**Last updated:** 2026-05-14

## Goal

`shell-system` is a UI-lib-free React component library for IDE-style application shells. Six primitives (`Shell`, `Panel`, `Toolbar`, `Splitter`, `SplitSurface`, `DockSurface`), three orthogonal appearance axes (Theme × Mode × Style) compiled by Style Dictionary, three orthogonal seam systems (tool catalog, modes, persistence), three Vite-based example apps that exercise every seam. Dual ESM+CJS, strict TypeScript + 2026 lint stack, co-located CSS, generated tokens.

## Where things stand

### Commit chain on master (atop `13146a7`)

```
6b0a087  Design-system: explicit axes, foundation/style split, Dockview bridge   ← this session
e0975bf  Lock the 5-style matrix: Voyager / Nautilus / Meadow / Observatory / Lantern
7819016  Token cleanup: symmetric theme×mode naming + Manhattan/SoHo scale coupling
446b351  Address 2026-05 review: contract fixes, a11y, lint scope, cascade test
13146a7  Docs: refresh ARCHITECTURE.md + handoff after the 2026 session
346c889  Adopt 2026 React/TS lint stack: strict ESLint + Biome v2
```

`6b0a087` is 72 files changed (+1869 / −871). Pushed to `origin/master`. Working tree clean.

### Public CSS API (current)

Consumer imports — minimum is foundation + one theme×mode + one style + components:

```ts
import 'shell-system/foundation.css';            // raw scales at :root — required
import 'shell-system/themes/default-dark.css';   // .shell-theme-default.shell-mode-dark
import 'shell-system/themes/default-light.css';  // .shell-theme-default.shell-mode-light
import 'shell-system/themes/ocean-dark.css';     // .shell-theme-ocean.shell-mode-dark
import 'shell-system/themes/ocean-light.css';    // .shell-theme-ocean.shell-mode-light
import 'shell-system/styles/voyager.css';        // .shell-style-voyager — full baseline-style contract
import 'shell-system/styles/nautilus.css';       // .shell-style-nautilus
import 'shell-system/styles/meadow.css';         // .shell-style-meadow
import 'shell-system/styles/observatory.css';    // .shell-style-observatory
import 'shell-system/styles/lantern.css';        // .shell-style-lantern
import 'shell-system/components.css';            // primitive component CSS — required
import 'shell-system/dockview-theme.css';        // optional, only when using DockSurface
```

All three appearance classes live on ONE element — default `<Shell>` root, SSR exception `<html>`. No split-across-ancestors. No implicit baseline (every axis carries an explicit class).

Removed export paths (asserted absent by `tests/css-exports.test.ts`): `./tokens.css`, `./styles.css`, `./themes/ocean.css`, `./styles/manhattan.css`, `./styles/soho.css`.

### Source token layout

- `tokens/foundation.json` — raw scales only: `space-*`, `font-{sans,mono}`, `leading-*`, motion (`dur-*`, `ease`), z-indices, `radius-pill`. NOTHING component-level lives here.
- `tokens/color-aliases.json` — `*-color` HSL aliases re-emitted at every theme×mode scope. Cascade-correctness depends on this.
- `tokens/styles/voyager.json` — **full baseline component-style contract**: `radius-*`, `pad-*`, `size-*` (including the new `size-menu-min: 220px`), `divider-size`, `text-*`, `weight-*`, `letter-spacing-*`, `opacity-*`. Plus deprecated `pad-2xs..xl` aliases relocated here (a follow-up can delete them).
- `tokens/styles/{nautilus,meadow,observatory,lantern}.json` — overrides on top of voyager. Build sources `[foundation.json, voyager.json, <style>.json]` and the filter keeps the emitted CSS self-contained.
- `tokens/themes/{default,ocean}/{dark,light}.json` — palette only, no geometry.

### Generated CSS (committed; `pnpm tokens` regenerates)

- `src/tokens/foundation.css` (`:root`)
- `src/tokens/themes/{default-dark,default-light,ocean-dark,ocean-light}.css` (same-element compound `.shell-theme-X.shell-mode-Y`)
- `src/tokens/styles/{voyager,nautilus,meadow,observatory,lantern}.css` (`.shell-style-X` — simple class)
- `src/tokens/dockview-theme.css` — **hand-authored** bridge. Selector is `.shell-dockview-theme, .shell-dockview-theme [class*='dockview-theme-']` — the inner-class match is load-bearing (see Dockview note below).

`scripts/build-tokens.mjs` has a pre-build clean step that wipes `src/tokens/foundation.css`, `src/tokens/themes/`, and `src/tokens/styles/` (plus defensive legacy paths) before each run. It does NOT touch `src/tokens/dockview-theme.css`.

### New public API surface

- `addDockPanel(api, spec, { tools: registry.tools })` — exported from `src/dock-surface/index.ts` + `src/index.ts`. Appends a panel via the live Dockview API without remounting `<DockSurface>` (which would reset tab/local tool state).
- `makePanelSpecFromToolPick({ registry, pick, savedConfigurations, id })` — exported from `src/tool-catalog/index.ts` + `src/index.ts`. Resolves built-in AND saved configs before baking params into a `DockPanelSpec`. Companion to the existing `registry.makePanelSpec(...)` which only resolves built-ins.
- `SavedConfigurationsStorage.clear()` is now REQUIRED on the interface. Bundled localStorage adapter enumerates and removes prefix-keyed entries; custom adapters must do the equivalent (server DELETE, IndexedDB clear, etc.). Hook's `clear()` delegates, so untouched-but-on-disk configs are wiped too.

### Demo apps

- `examples/ide-demo/src/appearance.ts` — explicit `shell-theme-default`, `shell-mode-{dark,light}`, `shell-style-{voyager,nautilus,meadow,observatory,lantern}`. No implicit baseline.
- `examples/db-explorer/` — uses the new `QueryResultBus` pattern (live callbacks flow through a host bus, not `DockPanelSpec.params`).
- `examples/story-workspace/` — uses the new `addDockPanel` + `makePanelSpecFromToolPick` helpers; light-mode tab strip renders correctly now (Dockview bridge fix).
- All three Vite apps build clean.

### Gates (final state)

- `pnpm tokens` ✅ — 10 generated CSS files
- `pnpm typecheck` ✅
- `pnpm check` (Biome 115 files) ✅
- `pnpm lint` ✅ — 0 errors, 7 warnings (down from 37 — most pre-existing warnings cleared during this session)
- `pnpm test` ✅ — **260/260** unit tests across 26 files
- `pnpm build` ✅
- `pnpm --filter ide-demo build` ✅
- `pnpm --filter db-explorer build` ✅
- `pnpm --filter story-workspace build` ✅
- `pnpm --filter ide-demo e2e` ✅ — **27/27**
- Stale-CSS sweep: empty

### Working tree

Clean. Nothing uncommitted.

## Resume instructions

For a fresh-context agent picking up this repo:

1. **Verify checkout.** `cd /Users/ryanpederson/Cosmos/shell-system && git log --oneline -3`. HEAD should be `6b0a087`. If not, `git fetch && git checkout master && git pull`.
2. **Install + smoke.** `pnpm install`. Then run the full gate:
   ```sh
   pnpm tokens && pnpm typecheck && pnpm check && pnpm lint && pnpm test && pnpm build && pnpm --filter ide-demo e2e
   ```
   Expected: green across the board. 260/260 unit tests, 27/27 e2e.
3. **Stale-CSS sweep** — must print nothing:
   ```sh
   find src/tokens dist -type f \( -name 'tokens.css' -o -name 'styles.css' -o -name 'light.css' -o -name 'ocean.css' -o -name 'manhattan.css' -o -name 'soho.css' \) -print
   ```
4. **Visual sanity (optional).** `pnpm --filter ide-demo dev` → http://127.0.0.1:5183/. Cycle through every (theme × mode × style) cell. All three classes should be co-present on the `.shell` root in every combination. Then `pnpm --filter story-workspace dev` → toggle light mode → confirm the Dockview tab strip is light beige, not near-black.
5. **Pick the next workstream.** ROADMAP.md candidates, ordered by "small/cheap" first:
   - **Delete the deprecated `pad-2xs..xl` aliases** from `tokens/styles/voyager.json`. They relocated there as a follow-up during the refactor; a usage grep against `src/` and `examples/` will tell you whether anything still consumes them. The CSS-tokenization invariant in `tests/invariants.test.ts` (the `--shell-pad-*` deprecation check) already discourages new use.
   - **Clear the remaining 7 lint warnings** if desired. `pnpm lint` shows them; mostly `@typescript-eslint/no-unsafe-*` warnings in adapter seams (use-saved-tool-configurations, use-local-storage-layout, dock-surface, split-surface).
   - **Add a third theme** (brass / moss / parchment / celestial). Recipe: `tokens/themes/<name>/{dark,light}.json` palette files + two BUILDS entries in `scripts/build-tokens.mjs` (one per mode; selector `.shell-theme-<name>.shell-mode-<mode>`; source includes `color-aliases.json` and `outputReferences: true`) + `tsup.config.ts` `TOKEN_CSS` rows + `package.json` exports + `tests/css-exports.test.ts` coverage. See ARCHITECTURE.md §6 cheat-sheet.
   - **Component-semantic color tokens** (`panel-bg`, `panel-header-bg`, `panel-body-bg`). Cross-cuts the theme axis; re-opens the `*-color` cascade pattern.
   - **Style-axis token-coverage breadth** — splitter handle thickness, panel body padding, tab geometry, motion durations could move into style-axis control. ROADMAP.md has the inventory.
   - **Publish to npm.** Pre-reqs in ROADMAP.md (license, version bump from 0.1.0, CHANGELOG, removing `private: true`).

## Decisions awaiting user

None. The refactor + every flagged review finding shipped together in `6b0a087`. Open follow-ups (the bullets in resume step 5) are all optional next-steps, not blocked decisions.

## Friction / lessons

These hurt during the session and would hurt again. Saved as memory entries in `~/.claude/projects/-Users-ryanpederson-Cosmos-shell-system/memory/`; surfacing for in-context reading:

- **Dockview-react v6.x bakes `dockview-theme-abyss` onto its internal `.dv-shell` element with no opt-out prop.** That descendant element sets every `--dv-*` to hardcoded dark colors at a scope CLOSER to the tab strip than our outer `.shell-dockview-theme` wrapper, shadowing the bridge by inheritance and painting the tabs near-black in light mode. Fix: the bridge selector is now `.shell-dockview-theme, .shell-dockview-theme [class*='dockview-theme-']` — class+class (0,2,0) wins over Dockview's (0,1,0). When upgrading `dockview-react`, re-verify in light mode that the tab strip's computed `background-color` resolves to `hsl(var(--shell-bg-2))`, not Dockview's `#1c1c2a`.
- **`getPropertyValue` returns the SUBSTITUTED value, not the `var()` literal.** A test that expects `padToolbarItem: 'var(--shell-space-6)'` will fail because the browser returns `'6px'`. The Voyager e2e test learned this the hard way.
- **React state vs DOM-mutation interaction.** Stripping a class directly via DOM and then clicking a button that re-asserts the SAME React state is a no-op — React doesn't re-render. The Voyager strip-then-apply e2e test rounds through Nautilus first to force the state change.
- **Renaming a file doesn't enforce a layer contract** — only a content split does. The first draft of this refactor proposed `tokens/base.json → tokens/foundation.json` "content unchanged." The user pointed out that `base.json` actually contained component-style tokens (`size-header`, `pad-toolbar-item`, etc.) and the rename alone left the new "exactly one style file is required" contract half a lie. Memory: `feedback_token_rename_layer_contract.md`.
- **Voyager is NOT a no-op identity** under the new contract — it declares the full component-style baseline. Tests that strip `.shell-style-voyager` should expect component-style variables to disappear while theme+mode variables remain.
- **`src/tokens/themes/` and `src/tokens/styles/` are generated-only.** The pre-build clean step wipes them entirely. Hand-authored CSS goes ONLY in `src/tokens/dockview-theme.css` at the directory root, which the clean step leaves alone.
- **CSS Variable Cascade fix is load-bearing.** `*-color` aliases re-emit at every theme×mode scope because `var()` substitution inside a custom-property happens at COMPUTED-VALUE TIME at the declaring element, and inheritance copies the substituted value. Without re-emission, descendants would inherit baked colors from the ancestor scope. `tests/cascade-invariant.test.ts` guards this and now covers four scopes (default-dark joined when it left `:root`). Do NOT remove `color-aliases.json` from any theme×mode build without re-checking that test.
- **Style files may not declare color tokens; theme files may not declare geometry tokens.** Two invariants in `tests/architecture-invariants.test.ts` enforce this at the JSON layer.
- **Workspace runs Node 20**, despite `@types/node@^22`. Don't use `fs.globSync` or other Node 22+ runtime APIs.
- **Codex hung after applying its last fix without writing a final summary** — be ready to query `node …/codex-companion.mjs status --all --json` and `cancel <job-id>` when a codex rescue stops emitting events. The work it did before hanging was correct; the next agent verified state and continued.

## Status snapshot

```
project_root: /Users/ryanpederson/Cosmos/shell-system
branch: master
head_commit: 6b0a087
ahead_of_origin: 0 (pushed)
overall_state: shipped — refactor + medium/low fixes + Dockview bridge fix all in one commit
working_tree: clean

# Library
primitives_dir: src/{shell,panel,toolbar,splitter,split-surface,dock-surface}
tool_catalog_dir: src/tool-catalog (now includes make-panel-spec-from-tool-pick.ts)
internal_dir: src/internal (not exported)
tokens_source: tokens/*.json (SSOT) — foundation.json + color-aliases.json + styles/*.json + themes/<name>/<mode>.json
tokens_generated: src/tokens/**/*.css (pre-build clean wipes themes/ and styles/; dockview-theme.css is hand-authored and survives)
tests_dir: tests
build_artifacts: dist/ (gitignored) — foundation.css + components.css + dockview-theme.css + 4× themes/<theme>-<mode>.css + 5× styles/<style>.css

# Appearance axes
theme_axis: default, ocean (both explicit)
mode_axis: dark, light (both explicit — no implicit baseline)
style_axis: voyager (baseline contract), nautilus, meadow, observatory, lantern
class_contract: all three of shell-theme-*, shell-mode-*, shell-style-* live on ONE element (Shell root default; <html> for SSR)
theme_files_layout: themes/{default-dark,default-light,ocean-dark,ocean-light}.css at .shell-theme-X.shell-mode-Y

# Public API additions this session
addDockPanel: src/dock-surface/index.ts + re-exported from src/index.ts
makePanelSpecFromToolPick: src/tool-catalog/index.ts + re-exported from src/index.ts
SavedConfigurationsStorage.clear: now required on the interface

# Dockview bridge
bridge_file: src/tokens/dockview-theme.css (HAND-AUTHORED — do not delete)
bridge_selector: .shell-dockview-theme, .shell-dockview-theme [class*='dockview-theme-']
bridge_reason: dockview-react v6.x bakes dockview-theme-abyss internally with no opt-out

# Gates (final)
typecheck: green
check_biome: green (115 files)
lint: 0 errors, 7 warnings (was 37 pre-session)
test_count: 260/260 across 26 files
e2e_count: 27/27 (ide-demo)
demo_builds: ide-demo + db-explorer + story-workspace all green
stale_css_sweep: empty

# Invariants
style_theme_content_contract: tests/architecture-invariants.test.ts
cascade_emission: tests/cascade-invariant.test.ts (4 scopes)
dead_override: tests/style-tokens.test.ts (Voyager exempt — it IS the baseline)
counter_style_axis_tokens: radius-input, size-header, size-toolbar, pad-toolbar-item
public_exports: tests/css-exports.test.ts
css_tokenization: tests/invariants.test.ts (covers primitives + tool-catalog + dockview-theme)
tool_zero_imports: tests/invariants.test.ts (covers ide-demo + db-explorer + story-workspace tool folders)
deprecated_pad_aliases_check: tests/invariants.test.ts ("--shell-pad-* aliases" describe block)
stale_css_guard: tests/architecture-invariants.test.ts ("stale-CSS guard" describe block)

# External versions
react: ^18 || ^19 (peer; dev 19.x)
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

# Deferred (optional follow-ups; ROADMAP.md has details)
- Delete deprecated pad-2xs..xl aliases from tokens/styles/voyager.json
- Clear remaining 7 lint warnings in adapter seams
- Component-semantic color tokens (panel-bg / panel-header-bg / panel-body-bg)
- Style-axis token-coverage breadth (handle thickness, panel body padding, tab geometry, motion duration roles)
- Third theme (brass / moss / parchment / celestial)
- Publish to npm (license, version bump, CHANGELOG, remove private:true)
- Re-verify Dockview bridge specificity on next dockview-react upgrade

# Companion artifacts
plan_file: /Users/ryanpederson/.claude/plans/iridescent-weaving-rainbow.md (approved + executed)
prior_session: handoff.prior-session.md (frozen snapshot from 2026-05-13 — do not edit)
memory_dir: ~/.claude/projects/-Users-ryanpederson-Cosmos-shell-system/memory/
```
