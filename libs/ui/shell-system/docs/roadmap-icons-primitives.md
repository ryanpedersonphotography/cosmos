# Roadmap — Icon Primitives + Example-App Migration

**Status:** SHIPPED. Phase 1.1 merged at commit `3e9f4aa` (icon primitives + tests); Phase 1.3 merged at commit `61302d5` (example-app migration + e2e smoke). Run artifacts archived to `.claude/orchestrate-roadmap/icons-run-archive/`. This file is the historical roadmap spec; consult it for design rationale, not current state.
**Last updated:** 2026-05-18 (status header), 2026-05-16 (body)

## Context

`PanelAction`, `ToolDescriptor`, `ToolConfiguration`, and `ContextMenuItem` all expose an `icon?: React.ReactNode` slot, but the library ships zero icon content. Every example app (`examples/ide-demo`, `examples/story-workspace`, `examples/db-explorer`) independently hand-rolls the same set of affordances using Unicode/emoji placeholders (📁 / ⓘ / ≡ / ▶ / ⟳ / ⌫ / 📚 / ⛬ / ⛁ / ▤). Unicode/emoji rendering is brittle across platforms and fonts and doesn't theme through shell tokens.

This roadmap closes that gap by shipping a small suite of hand-rolled inline-SVG icon primitives matching shell-system's token aesthetic, then migrating the three example apps off Unicode placeholders.

**Source.** Future-Work candidate `Icon + UI-Interaction Affordance Primitives` in `docs/roadmap-interaction-primitives.md:646–673`.

**Constraint anchor.** `AGENTS.md:20` forbids new UI-lib dependencies — no `lucide-react`, no `@radix-ui/icons`, no `phosphor-react`. `AGENTS.md:21` forbids Story/component-workshop hosts — no Storybook, no Ladle, no React Cosmos. Visual verification is the three example apps plus their Playwright e2e tests.

## Decomposition rationale

Three sub-phases, two committed:

1. **Phase 1.1 — Icon primitives + tests** (committed). The ~10–12 inline-SVG icons named in the candidate, with token-driven sizing and `currentColor` color inheritance, plus unit tests. New primitive directory `src/icons/`, following `AGENTS.md:48` "Where new code goes — New primitive" convention.
2. **Phase 1.2 — `IconButton` primitive** (**DROPPED — out of scope**). See rationale below.
3. **Phase 1.3 — Example-app migration + e2e smoke** (committed). Replace emoji/Unicode placeholders across `examples/ide-demo`, `examples/story-workspace`, `examples/db-explorer` with the new icon primitives; add a Playwright e2e smoke in `examples/ide-demo/e2e/` (the canonical feature canary per `AGENTS.md:58`) that asserts icons render with the expected token-driven size and `currentColor` resolution.

### Why no `IconButton` sub-phase

The candidate scope (`docs/roadmap-interaction-primitives.md:661`) flags an "optional `IconButton`" — "thin wrapper that composes a button affordance + size/color tokens + the icon slot (sub-case of `PanelAction` if it already covers this; revisit)."

Reading `src/panel/panel-action.tsx` (46 lines, verified):

- `PanelActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement>` — full button surface.
- `'aria-label': string` is **required** — icon-only-button accessibility is enforced at the type level.
- `icon?: React.ReactNode` is the icon slot.
- `asChild?: boolean` lets consumers swap in `<Link>`, custom router elements, etc. via the `Slot` internal — i.e., it's already the polymorphic composition pattern an `IconButton` would want.
- Class `shell-panel-action` carries the button affordance (button styling, focus ring, hover, etc.) via `src/panel/panel.css`.

`PanelAction` is *already* the "button + icon slot + a11y" composition the candidate gestures at. Auditing call sites:

- `examples/ide-demo/src/App.tsx:352, 435` — `<PanelAction>` for refresh / clear console.
- `examples/db-explorer/src/App.tsx` — panel-header icons (not icon-buttons; the icons live in `Panel.Header`'s `icon` slot, not as actionable buttons).
- `examples/story-workspace/src/App.tsx` — same pattern as db-explorer.

Every actionable icon-only button in the three example apps today is already a `PanelAction`. There is no demonstrated second use-site that needs a generalized `IconButton` outside a panel header. Per `AGENTS.md:9–13` ("Narrow primitives over big-feature components — six primitives, each independently liftable"), shipping a second button-affordance primitive without a demonstrated second consumer is premature abstraction.

**Decision.** Drop the `IconButton` sub-phase. If a future consumer needs an icon-button outside a panel header (e.g., a toolbar icon-only button — note `Toolbar.Item` accepts children, not a dedicated icon slot; toolbar icons today are inline text/glyph), revisit then. The icons shipped in Phase 1.1 work fine inside `PanelAction` via the existing `icon` prop, so the migration in Phase 1.3 is unblocked.

## Future-work appendix

Deferred during Phase 0 scaffolding; reconsider after Phase 1.3 ships:

- **`IconButton` primitive.** Promote if/when a real consumer site needs an icon-only button outside `Panel.Header`'s `actions` slot. The two natural surfaces would be: (a) `Toolbar.Item`'s children consumed as an icon-only button mode, or (b) a standalone `IconButton` re-export. Either way, it builds on Phase 1.1's icons.
- **Token-driven stroke width.** Phase 1.1 fixes stroke at `currentColor` / 1.5px via the SVG itself. A future iteration could expose `--shell-icon-stroke-*` tokens. Out of scope for v1.
- **Additional icons.** The starter set covers documented affordances in the three example apps + the candidate's named list. New icons get added one at a time as consumers need them.

---

# Phase 1.1 — Icon primitives + tests

Ship the starter set of inline-SVG icon primitives in a new `src/icons/` directory, plus unit tests covering size token wiring and `currentColor` inheritance. No example-app changes; no `PanelAction` changes.

## Files to edit

- `src/icons/icons.tsx` — implementation of all 11 icon primitives (`Gear`, `Kebab`, `ChevronDown`, `ChevronRight`, `Close`, `Plus`, `Refresh`, `DragHandle`, `Folder`, `Info`, `Play`) as named exports.
- `src/icons/icons.css` — base `.shell-icon` class (size: `var(--shell-icon-size, var(--shell-space-16))`; flex inline-block; default `currentColor` fill/stroke wiring).
- `src/icons/index.ts` — re-exports the 11 icons plus the shared `IconProps` type.
- `src/index.ts` — re-export every icon name + `IconProps` from `./icons`.
- `tests/icon-primitives.test.tsx` — unit tests (see Verification).
- `tests/architecture-invariants.test.ts` — extend `expectedExports` with the 11 icon names + `IconProps`.
- `ARCHITECTURE.md` — mention the icons set in §2 (alphabetized into the primitives table).
- `README.md` — add an "Icons" row to the API table.
- `docs/feature-map.md` — regenerated by `pnpm docs` (do not hand-edit).
- `docs/public-api.md` — regenerated by `pnpm docs` (do not hand-edit).

## Files NOT to touch

- `src/panel/**` — `PanelAction` is unchanged in this phase; icons go in via its existing `icon` prop later in Phase 1.3.
- `src/tokens/**` — no new tokens required; reuse `--shell-space-*` for sizing. Generated CSS under `src/tokens/themes/` and `src/tokens/styles/` is regen-only (`AGENTS.md:32`).
- `tokens/*.json` — no new token sources required.
- `examples/**` — all example-app changes happen in Phase 1.3, not here.
- Other primitive directories (`src/shell/**`, `src/toolbar/**`, `src/splitter/**`, `src/split-surface/**`, `src/dock-surface/**`, `src/tool-catalog/**`, `src/persistence/**`, `src/internal/**`, `src/types/**`).

## Design constraints

- All icons inline-SVG. No `<img>`, no font-icon hack, no external icon package, no UI-lib dep (`AGENTS.md:20`).
- Each icon is a `React.forwardRef<SVGSVGElement, IconProps>` so consumers can ref the SVG (useful for measure / a11y wiring).
- `IconProps` = `Omit<React.SVGAttributes<SVGSVGElement>, 'children'>`. Consumers may pass `className`, `style`, `aria-*`, etc. and they pass through.
- Default `aria-hidden="true"` — icons are decorative by default; consumers add their own `aria-label` if they want an icon to be semantic (mirrors `PanelAction`'s "icon is decorative; the button supplies the label" pattern).
- Sizing via CSS, not the SVG `width`/`height` attributes. The SVG `width`/`height` attrs are omitted; the CSS class sets `width` and `height` to `var(--shell-icon-size, var(--shell-space-16))`. Consumers override per-instance with `style={{ '--shell-icon-size': 'var(--shell-space-20)' }}` or by setting `--shell-icon-size` on an ancestor.
- Color via `currentColor` — every `fill` and `stroke` in the SVG markup is `currentColor`. Consumers theme by setting `color` on the icon or an ancestor; no `color` prop on icons.
- `viewBox="0 0 16 16"` for all icons; stroke width `1.5` where applicable. This is the only hardcoded geometry — icon paths are drawn against a 16-unit canvas, then scaled by the token-driven CSS size.
- Preserve ADR-0002 type-erasure invariant (icons are inert React nodes; no registry boundary impact). No new `eslint-disable no-explicit-any` directives needed.
- Public-export workflow: after editing `src/index.ts`, the next `pnpm ready` runs `pnpm docs` and the freshness invariant. The `expectedExports` extension in `tests/architecture-invariants.test.ts` keeps the contract observable (`AGENTS.md:48` "Where new code goes — New primitive").

## Shape

```tsx
// src/icons/icons.tsx (sketch — names + signature only)
export type IconProps = Omit<React.SVGAttributes<SVGSVGElement>, 'children'>;

export const Gear = React.forwardRef<SVGSVGElement, IconProps>(function Gear(
  { className, 'aria-hidden': ariaHidden = true, ...props },
  ref,
) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 16 16"
      aria-hidden={ariaHidden}
      className={cx('shell-icon', className)}
      {...props}
    >
      {/* path drawn against 16x16 viewBox, stroke=currentColor strokeWidth=1.5 */}
    </svg>
  );
});
```

```css
/* src/icons/icons.css */
.shell-icon {
  display: inline-block;
  flex-shrink: 0;
  width: var(--shell-icon-size, var(--shell-space-16));
  height: var(--shell-icon-size, var(--shell-space-16));
  /* fill/stroke come from currentColor via the SVG markup, no rule needed here */
}
```

## Verification

- `tests/icon-primitives.test.tsx` covers:
  - **Render** — every one of the 11 icons mounts to an `<svg>` with `viewBox="0 0 16 16"` and class `shell-icon`.
  - **Size token wiring** — when a parent sets `style={{ '--shell-icon-size': '24px' }}`, the rendered SVG's CSS-level `width` is `24px` (assert via the inline-style on a wrapper + computed-style on the SVG; note jsdom limitation — assert `getComputedStyle` returns the substituted value where possible, or fall back to a CSS-text invariant check on `src/icons/icons.css`).
  - **`currentColor` wiring** — every `fill`/`stroke` in the rendered SVG markup is `currentColor` (assert by querying `<path>` / `<line>` / `<circle>` etc. and checking their attribute values).
  - **Class merge** — passing `className="custom"` results in `class="shell-icon custom"` (consumer override works).
  - **Ref forwarding** — `React.useRef<SVGSVGElement>(null)` populates after mount (proves the `forwardRef` wiring).
  - **`aria-hidden` default + override** — default is `true`; consumer setting `aria-hidden={false} aria-label="X"` round-trips.
  - **Pass-through assertion proves wiring**, not just no-crash (per `AGENTS.md:60` + the `feedback_pass_through_tests.md` lesson): the test must assert the DOM contract requires the prop to have been forwarded — e.g., the className appearing on the `<svg>` element, not just on a wrapper.
- `pnpm ready` is green: typecheck + biome + lint (zero warnings) + vitest + build + recursive example typecheck + ide-demo e2e + starter-workspace e2e.
- `pnpm docs` regenerated `docs/feature-map.md` and `docs/public-api.md`; the freshness invariant in `tests/architecture-invariants.test.ts` passes.
- ADR-0002 baseline counts unchanged (icons add no registry boundary).
- No new dependency entries in `package.json`.

# Phase 1.3 — Example-app migration + e2e smoke

Replace Unicode/emoji icon placeholders in the three example apps with the icon primitives from Phase 1.1. Add a Playwright e2e in `examples/ide-demo/e2e/` (the canonical feature canary, `AGENTS.md:58`) that asserts icons render at the token-driven size with `currentColor` resolution and without layout shift.

## Files to edit

- `examples/ide-demo/src/App.tsx` — replace 📁 / ⓘ / ≡ / ▶ / ⟳ / ⌫ with `Folder` / `Info` / `Kebab` / `Play` / `Refresh` / `Close` (best-mapping; see Design constraints for the mapping table).
- `examples/story-workspace/src/App.tsx` — replace 📚 / ≡ / ⛬ with `Folder` / `Kebab` / `Gear` (or closest match — Phase 1.1's actual icon list governs).
- `examples/db-explorer/src/App.tsx` — replace ⛁ / ≡ / ▤ with the appropriate icon primitives.
- `examples/ide-demo/e2e/icons.spec.ts` — new Playwright spec covering icon render + computed size + color inheritance + layout-shift absence.

## Files NOT to touch

- `src/**` — Phase 1.1 already shipped the primitives; no further source edits needed in this phase.
- `tests/**` — unit tests for the icons themselves live in Phase 1.1's `tests/icon-primitives.test.tsx`.
- `src/tokens/**` — no new tokens.
- `tokens/*.json` — no new token sources.
- `examples/starter-workspace/**` — the starter is intentionally minimal (`AGENTS.md:50` "demonstrates the canonical wiring + replace the catalog"); not in scope for migration.
- The other examples' `e2e/*.spec.ts` files unrelated to icons.
- `ARCHITECTURE.md` / `README.md` — already updated in Phase 1.1.

## Design constraints

- **Mapping table.** Each Unicode placeholder maps to exactly one icon primitive name from Phase 1.1's set:
  - 📁 → `Folder`
  - ⓘ → `Info`
  - ≡ → `Kebab` (the "more menu" affordance)
  - ▶ → `Play`
  - ⟳ → `Refresh`
  - ⌫ → `Close` (best-fit for the existing "clear console" action; if the candidate set lacks a closer match, document the substitution in the spec amendment, not silently in code)
  - 📚 → `Folder` (story-workspace's library affordance)
  - ⛬ → `Gear`
  - ⛁ → `Folder` (db-explorer's "tables" affordance)
  - ▤ → `Kebab` (db-explorer's "results" affordance — alternatively `Info`; pick one and apply consistently)
  - ◰ / ⌘ / ⛁ in db-explorer's mode switcher (line 66) — leave as text labels for now; mode-switcher iconography is out of scope (`Toolbar.Item` doesn't have a documented icon slot).
- Replace the `<span aria-hidden="true">EMOJI</span>` wrapper with the bare icon component — the icon's default `aria-hidden="true"` covers the same decorative-only semantic.
- `PanelAction` instances that pass `icon="⟳"` as a string must change to `icon={<Refresh />}` (the prop is typed `React.ReactNode`, so this is type-safe today).
- Do NOT change `Panel.Header`'s `icon` prop API. Existing icon-slot consumers swap their emoji `<span>` for the new component — no header surface changes.
- No new dependencies. No new tokens.
- Preserve every other behavior — the mode-switcher labels, the toolbar text labels, the panel titles, the panel-action `aria-label`s. The diff should be a 1:1 swap, not a refactor.
- ADR-0002 baseline counts unchanged.

## Verification

- `examples/ide-demo/e2e/icons.spec.ts` covers:
  - **Render** — every panel-header icon and every panel-action icon in the ide-demo renders as an `<svg class="shell-icon">` (not a `<span>`).
  - **Token-driven size** — at default, a representative icon's computed `width` equals the resolved value of `var(--shell-space-16)` in the active theme. Use Playwright's `evaluate` + `getComputedStyle` (jsdom can't compute CSS vars; this MUST run in Playwright, not vitest — per the `feedback_jsdom_css_variables.md` memory).
  - **Color inheritance** — set a parent's `color` to a known hex via `page.evaluate`, then assert the icon's computed `stroke` or `fill` equals that color (proves `currentColor` resolution end-to-end).
  - **No layout shift** — capture a screenshot of the panel header before and after replacement (or run the migration's e2e against a freshly migrated ide-demo without prior baseline; the spec asserts the rendered icon's bounding box matches the expected token size within a 1px tolerance, not that nothing moved — Playwright's positional assertions cover this without needing a frozen baseline).
- `pnpm --filter ide-demo e2e` green.
- `pnpm --filter story-workspace e2e` green (existing e2e specs continue to pass — icon swap is purely cosmetic).
- `pnpm --filter db-explorer e2e` green.
- `pnpm ready` repo-level green.
- No baselines / snapshots updated unless explicitly approved per the user's global rule.

---

## Phase Map

| Phase | Title | Deps |
|-------|-------|------|
| 1.1 | Icon primitives + tests | (none) |
| 1.3 | Example-app migration + e2e smoke | 1.1 |

Phase 1.2 (`IconButton`) was decomposed and dropped at Phase 0; see "Decomposition rationale" above. Phase numbering preserves 1.1 → 1.3 to keep the candidate's mental model legible; the gap is intentional.

---

## Critical files (cold-context reference)

**Files this roadmap touches:**
- `src/icons/{icons.tsx,icons.css,index.ts}` (new) — Phase 1.1
- `src/index.ts` — Phase 1.1
- `tests/icon-primitives.test.tsx` (new) — Phase 1.1
- `tests/architecture-invariants.test.ts` — Phase 1.1 (`expectedExports` extension)
- `ARCHITECTURE.md`, `README.md` — Phase 1.1 (docs entries)
- `examples/ide-demo/src/App.tsx`, `examples/story-workspace/src/App.tsx`, `examples/db-explorer/src/App.tsx` — Phase 1.3
- `examples/ide-demo/e2e/icons.spec.ts` (new) — Phase 1.3

**Load-bearing files referenced (do not change):**
- `src/panel/panel-action.tsx:5–46` — the existing icon-button shape that `IconButton` would have duplicated. Drives the "drop 1.2" decision.
- `tokens/foundation.json:2–21` — `space-*` tokens reused for icon sizing. No new entries.
- `AGENTS.md:20` — no new UI-lib deps.
- `AGENTS.md:21` — no Storybook/Ladle/React Cosmos.
- `AGENTS.md:48` — new-primitive convention.
- `AGENTS.md:58` — ide-demo is the canonical e2e feature canary.

---

## Phase verification summary

Each phase is "done" when:
- **1.1:** `pnpm ready` green; `tests/icon-primitives.test.tsx` covers render + size token + `currentColor` + class merge + ref forward + `aria-hidden` default; architecture-invariants test passes with extended `expectedExports`; `pnpm docs` regen produced no surprise diff; no new deps; ADR-0002 baselines unchanged.
- **1.3:** `pnpm --filter ide-demo e2e` green (including the new `icons.spec.ts`); the other two examples' e2e green; `pnpm ready` repo-level green; no source edits outside `examples/` and the one new e2e spec.
