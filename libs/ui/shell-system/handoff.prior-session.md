**Status:** Steps 1–7 complete + 5 codex adversarial passes. Library surface stable, ide-demo composes every primitive. Codex pass 5 surfaced 2 fresh demo-only findings (1 high / 1 medium) — open. Step 8 (README) not started.
**Last updated:** 2026-05-13

## Goal

A React component library for IDE-style application shells. Six composable primitives (Shell · Panel · Toolbar · Splitter · SplitSurface · DockSurface), a workspace-linked Vite demo (`examples/ide-demo`) that exercises every primitive, three external library wrappers (`dockview-react` · `react-resizable-layout` · `react-resizable-panels`), and a strict-TS / dual ESM+CJS / co-located-CSS build pipeline. Architectural invariants: composition flows downward only (Shell → Surface → Panel → Tool); tools have **zero** shell-system imports; all visual values are CSS custom properties; no theme provider; no CSS-in-JS. Library ships UI-lib-free (no Radix, no Base UI as runtime dep).

## Where things stand

### Library — `/Users/ryanpederson/Cosmos/shell-system/`

- `package.json` — v0.0.0 (unpublished). Peer: react `^18 || ^19`. Runtime deps: `dockview-react@^6.2.2` · `react-resizable-layout@^0.7.3` · `react-resizable-panels@^4.11.1`. Exports map declares `.` · `./tokens.css` · `./styles.css` · `./dockview-theme.css`. Build via `tsup`, test via `vitest`.
- `src/index.ts` — public barrel. Exports: `Shell` · `useShell` · `Panel` · `PanelAction` · `Toolbar` · `Splitter` · `SplitterHandle` · `useSplitter` · `SplitSurface` · `DockSurface` plus re-exported react-resizable-panels hooks (`useDefaultLayout` · `useGroupRef` · `useGroupCallbackRef` · `usePanelRef` · `usePanelCallbackRef` · `isCoarsePointer`) and every associated type. `src/internal/cx.ts` is private.
- `src/shell/` — Shell + 6 Region children + ShellEdge + useShell context. Edge-resize math is shell-relative via `containerRef`. Region size 0 = no render (omitted-region invariant). `user-select: none` lives only on `.shell-edge`. Optional `elementRef` prop forwards the root div.
- `src/panel/` — Panel + Panel.Header + Panel.Body + PanelAction. Tone via `data-tone`. Body modifiers via `data-flush` / `data-noscroll`.
- `src/toolbar/` — Toolbar + Item / Spacer / Divider / Label. Orientation / tone / size via `data-*`.
- `src/splitter/` — Splitter + SplitterHandle + useSplitter. Wraps `react-resizable-layout`'s `useResizable` + adds Home/End, preventDefault on handled keys (axis-aware), disabled-aware key swallowing, ref-based onChange (no mount emit, no callback-identity emit, no StrictMode replay). `tabIndex=0` default, `-1` when `aria-disabled`.
- `src/split-surface/` — SplitSurface + SplitSurface.Pane. Wraps `Group`/`Panel`/`Separator`. Recursive Fragment-flattening on children with dev-mode throw on non-Pane non-Fragment. Re-exports v4 hooks + types.
- `src/dock-surface/` — DockSurface wraps `dockview-react`. `tools` registry + `initialLayout: DockPanelSpec[]` + `onReady` escape hatch. Internal `createToolAdapter` keeps tools Dockview-agnostic — tools receive `{ params }` only. Wrapper carries `.shell-dock-surface` + `.shell-dockview-theme` classes.
- `src/tokens/{tokens.css, dockview-theme.css}` — design tokens (dark default) + `--dv-* → --shell-*` mapping covering all 51/51 generic Dockview 6 variables.
- `tests/` — 9 files / 101 tests, all green. `tests/setup.ts` adds a no-op `ResizeObserver` stub (jsdom 26 lacks it; react-resizable-panels' Group constructs one on mount).
- `dist/` — gitignored. After `pnpm build`: `index.js` (ESM 17.49 KB) · `index.cjs` (CJS 19.55 KB) · `index.d.ts`/`.d.cts` (20.13 KB) · `tokens.css` (5.84 KB) · `styles.css` (12.95 KB) · `dockview-theme.css` (4.02 KB) + sourcemaps.
- `docs/react-resizable-panels-v4-reference.md` — 461-line authoritative v4 reference (cross-checked against installed `.d.ts` 4.11.1 + the bvaughn/react-resizable-panels repo source). Lifted SplitSurface design from this doc.
- `README.md` — placeholder (one paragraph). Full text is step 8.
- `pnpm-workspace.yaml` — includes `.` + `examples/*`.

### Demo — `/Users/ryanpederson/Cosmos/shell-system/examples/ide-demo/`

- Vite 6 + React 19 + TS. `package.json` declares `shell-system: workspace:*` + `dockview-react: ^6.2.2`. Strict-TS tsconfig mirrors the root.
- `src/App.tsx` — composes every primitive in one tree. Imports `shell-system/{tokens,styles,dockview-theme}.css` + `dockview-react/dist/styles/dockview.css` (in that order). Layout: Shell with `defaultSizes={top:32, left:240, right:280, bottom:200, footer:22}`. Top=Toolbar; Left=Panel(FileTree); Center=DockSurface(Welcome + 2 Editor tabs); Right=SplitSurface(vertical: Inspector + Outline); Bottom=Panel(Console); Footer=custom statusbar.
- `src/tools/{FileTree,Inspector,Console,Outline,Editor,Welcome}.{tsx,css}` — six leaf components. **Zero shell-system imports** in any tool. Each styles against `--shell-*` tokens by reference.
- Dev server stops cleanly; not running.

### Commit chain

```
15a62ad Step 6 — examples/ide-demo Vite app exercising all six primitives
20b2679 Fix Codex pass-4 #1 — undefined defaultSizes values bypassed the 0 default
ff8d09d Fix Codex pass-3 findings #1–#4
9a0c830 Step 5 — SplitSurface + DockSurface wrappers
e5aada6 Step 4 — Shell with edge resizers via useSplitter
237e488 Fix Codex re-review: preventDefault on splitter-handled keys
0937431 Fix Codex adversarial-review findings #1–#5
06ad5bc Scaffold + leaf primitives (Panel, Toolbar, Splitter)
```

## Resume instructions

A fresh-context agent picking this up should be able to ship from here. Run in order:

1. **Verify checkout.** `cd /Users/ryanpederson/Cosmos/shell-system && git log --oneline -10` — top commit should be `15a62ad`. `pnpm install` to make sure workspace links are wired.
2. **Re-run the QA gate.** `pnpm typecheck && pnpm test && pnpm build`. Expected: typecheck clean, 101/9 green, ESM ~17 KB / CJS ~19 KB / `.d.ts` ~20 KB. Then `pnpm --filter ide-demo typecheck && pnpm --filter ide-demo build`. Both clean.
3. **Address codex pass 5 findings** (see "Decisions awaiting user"). Both touch only `examples/ide-demo/` — neither affects the library or the published surface.
4. **Step 8 — write the README.** Required sections per the original prompt: install · seam diagram (ASCII or SVG) · 5-line quickstart · full API table · "When to use Splitter vs SplitSurface" decision guide. Source-of-truth references:
   - Public API: `src/index.ts` (all named exports + types).
   - v4 docs reference: `docs/react-resizable-panels-v4-reference.md` (use for the SplitSurface API table and the "decision guide" framing).
   - Architectural invariants: this handoff's Goal section + the "What NOT to do" list from the original prompt.
   - Demo: `examples/ide-demo/src/App.tsx` already exercises every primitive — a trimmed version is a natural 5-line quickstart starting point.
5. **(Optional) Visual diff against reference v2.** Demo dev server: `pnpm --filter ide-demo dev` → `http://localhost:5183/`. Reference v2 bundle: `/Users/ryanpederson/Cosmos/cosmos-creator-v3/bundle.html`. Open both, diff by eye. Spec says pixel-perfect not required — layout, density, color, and motion should feel the same.
6. **Sixth codex pass** after step 8 if you want a final "ship-ready" sign-off. Pattern: dispatch via `node "/Users/ryanpederson/.claude/plugins/cache/openai-codex/codex/1.0.4/scripts/codex-companion.mjs" adversarial-review "<prompt>"` with `run_in_background: true`. Note: a fresh git init is **already** in place — codex needs it.

## Decisions awaiting user

### Codex pass 5 — 2 fresh findings (verbatim from codex)

#### [high] Demo scripts rely on untracked root dist output (`examples/ide-demo/package.json:6-10`)
The demo runs Vite/tsc directly, but its `shell-system` workspace dependency resolves through the root package exports to `dist/*`. That `dist/` directory is gitignored and these scripts never build it. Inferred impact: a fresh checkout, or a repo after `pnpm clean`, can fail `ide-demo` dev/typecheck/build or run against stale local output instead of the current source.
**Recommendation:** Make the demo self-contained: add `predev`/`prebuild`/`pretypecheck` scripts that build the root package first, or alias the demo to the source files with matching TS/Vite path config.
**Default fix:** add `"predev": "pnpm --filter shell-system... -F=!ide-demo build"` (or equivalent `cd .. && pnpm build`) to all three demo scripts. ~5 minutes.

#### [medium] Editor DockSurface params are discarded (`examples/ide-demo/src/App.tsx:30-32`)
`dockTools` casts `Editor` to `DockTool<unknown>`, but DockSurface tools receive a `params` prop while `Editor` expects a top-level `filename` prop. The `App.tsx` tab passes `{ filename: 'App.tsx' }`, but Editor never reads it, so both editor tabs render the default `main.tsx` content. This hides a broken params path and weakens the demo's DockSurface coverage.
**Recommendation:** Remove the unsafe cast and either make `Editor` accept `{ params?: { filename?: string } }` as a DockTool, or register it through an adapter that maps `params.filename` to `filename`.
**Default fix:** change `Editor.tsx` to read `params.filename`, drop the cast — keeps Editor portable as a DockTool. ~5 minutes.

### README scope / style
The prompt says "install · seam diagram · 5-line quickstart · full API table · 'When to use Splitter vs SplitSurface' decision guide." Open question: how detailed should the API table be — full prop list per primitive (long) or a high-level table with link to type defs (short)? Recommend high-level table + JSDoc-comments-are-source-of-truth pointer.

### Demo testing
The demo has zero tests today. The library has 101. Open question for step 7's "demo runs cleanly" gate: do we want a single Playwright smoke test that boots the demo, asserts the layout, and screenshots the home view? Worth it if you care about regression detection during README iteration. Not required by the original prompt.

## Captured but frozen

- **Visual diff automation** — not built. Could spawn a Playwright + ODiff harness like the cosmos-creator-v3 a11y audit, but the prompt explicitly says "pixel-perfect not required". Frozen as a step-8-or-later optional.
- **shell-system v0.1.0 publish** — version is still v0.0.0. The package.json is private. Promotion to a real semver + publish is out of scope; the prompt only required the library to "build, test, demo runs". Frozen until you want to ship to npm.
- **Splitter `Splitter` (render-prop) vs `Splitter.Handle` (slot) — both shipped** per spec. The slot path is what the Shell uses internally; the render-prop path is the consumer-facing simple two-pane API. Both have tests.

## Friction / lessons

- **ResizeObserver missing from jsdom 26.** `react-resizable-panels`' Group constructs one on mount, throws "n is not a constructor" in vitest. Fix lives in `tests/setup.ts` as a no-op stub. Documented inline. Don't be surprised when the same shim is needed for any new test that exercises Group/Panel.
- **noUncheckedIndexedAccess + vitest mock indexing.** Bare `onReady.mock.calls[0][0]` fails TS2532 under strict. Pattern that works: `onReady.mock.calls[0]?.[0] as T | undefined` followed by `expect(api).toBeDefined()` and optional-chained downstream access.
- **react-resizable-layout's `useResizable` clamps `initial` up to `min` internally.** Shell needed `min: initialSizes.X === 0 ? 0 : minX` to keep omitted regions at 0 width — minLeft / minRight default 120, which would otherwise leak 120-px phantom tracks. Don't drop the conditional.
- **Spread-merge with optional values breaks when undefined comes through.** `{...DEFAULT_SIZES, ...defaultSizes}` lets `defaultSizes={{ left: persisted.left }}` overwrite the 0 default with `undefined` (because `exactOptionalPropertyTypes: false`). Use explicit nullish-coalesce per key: `left: defaultSizes?.left ?? DEFAULT_SIZES.left`. Same trap exists in any prop normalization — prefer per-key `??` over spread when the source might have explicit-undefined values.
- **React.Children + `child.type === SomeComponent` does not traverse Fragments.** Fragment's `child.type` is the Fragment symbol, not the inner component. `flattenPanes` in `src/split-surface/split-surface.tsx` is the reference pattern — recursive descent + dev-mode throw on unsupported children. Reuse this if any other primitive needs to read its children.
- **CSS distribution: TSX imports vs separate stylesheets.** tsup's default `.css` handling is awkward; we sidestepped by NOT importing CSS in TSX and instead using `onSuccess` to copy `tokens.css` + `dockview-theme.css` verbatim and concatenate primitive CSS into `dist/styles.css`. Consumers import the three subpaths once at app root. Don't try to re-introduce per-file CSS imports without a plan for the bundler resolution.
- **dockview-react also needs `dockview-react/dist/styles/dockview.css`** for structural CSS. Our `dockview-theme.css` only re-themes; it doesn't replace dockview's own layout CSS. App.tsx in the demo imports all four in the right order; consumers of the library must do the same. Documented in `DockSurface` JSDoc.
- **`/codex:adversarial-review` requires a git repo.** Already noted in user memory. The shell-system project is git-initialized; that's why the pattern works. Don't expect codex to work in a non-git directory.
- **Workspace `workspace:*` + Vite dev requires the library's `dist/` to exist.** Vite resolves `shell-system` through the root exports map → `dist/*.js`. If you run `pnpm clean` or check out fresh, you must `pnpm build` before `pnpm --filter ide-demo dev`. **This is codex pass 5 finding #1** — recommended fix is `predev`/`prebuild` scripts in the demo.
- **DockSurface tool adapter loses parameter typing if you bypass the contract.** App.tsx currently casts `Editor as DockTool<unknown>` because Editor's signature is `{ filename }` not `{ params: { filename } }`. The DockSurface adapter assumes the latter. **This is codex pass 5 finding #2** — fix at the Editor source or via a registration adapter. Don't use the cast as a pattern.
- **The original prompt's "percentage-based sizing" for SplitSurface was outdated v3 framing.** v4 accepts `number | string` (px / % / em / rem / vh / vw). SplitSurfacePaneProps already passes the union through correctly; just ignore the prompt phrasing if it bites you.

## Status snapshot

```
project_root: /Users/ryanpederson/Cosmos/shell-system
overall_state: steps_1-7_done; step_8_pending; 2 codex_pass_5_findings_open
HEAD: 15a62ad

# Library
public_api_barrel: src/index.ts
primitives_dir: src/{shell,panel,toolbar,splitter,split-surface,dock-surface}
internal_dir: src/internal (not exported)
tokens_dir: src/tokens
tests_dir: tests
typecheck: passing
test_count: 101 / 9 files
build_artifacts: dist/ (gitignored) — ESM 17.49 KB / CJS 19.55 KB / .d.ts 20.13 KB / 3 CSS files (~22.81 KB total)

# Demo
demo_dir: examples/ide-demo
demo_typecheck: passing
demo_build: clean (vite v6.4.2 production, 52 modules, 545 KB JS / 117 KB CSS)
demo_dev_url: http://localhost:5183 (server stopped at handoff time)
tools_dir: examples/ide-demo/src/tools (6 files; zero shell-system imports each)

# Codex history
codex_passes_run: 5
codex_findings_total: 13 (8 high, 5 medium)
codex_findings_open: 2 (1 high, 1 medium — both demo-only, see Decisions awaiting user)
codex_companion_script: /Users/ryanpederson/.claude/plugins/cache/openai-codex/codex/1.0.4/scripts/codex-companion.mjs

# Decisions / open work
step_8_status: not started; required sections in Resume #4
codex_p5_findings_status: open; default fixes documented in Decisions awaiting user

# External versions
react: ^19 (peer; installed dev 19.2.6)
dockview-react: ^6.2.2
react-resizable-layout: ^0.7.3
react-resizable-panels: ^4.11.1
tsup: ^8.5.1
vitest: ^3.2.0
typescript: ^5.7.0
vite: ^6.0.0 (ide-demo only)

# Reference docs
v4_reference: docs/react-resizable-panels-v4-reference.md
visual_ground_truth: /Users/ryanpederson/Cosmos/cosmos-creator-v3/bundle.html (reference v2)
```
