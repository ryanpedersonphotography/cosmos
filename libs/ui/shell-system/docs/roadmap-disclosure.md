# Roadmap — Disclosure / Reveal Behavior Primitives

**Status:** SHIPPED. Phases 1.1 / 1.2 / 1.3 merged at commits `fbb97d5`, `e020a2d`, `0bfe39b`. Run artifacts archived to `.claude/orchestrate-roadmap/disclosure-run-archive/`. The `examples/ide-demo` target referenced below is STALE (deleted in the e2e-harness-extraction run); the primitives now live in `examples/showcase/` and `tests/e2e-app/`. This file is the historical roadmap spec.
**Last updated:** 2026-05-19 (status header)

**Run:** ONE run, 3 phases (`useDisclosure` → `Reveal` + mount policy → `ShellRegionToggle`).
**Parent candidate:** [`docs/roadmap-interaction-primitives.md`](./roadmap-interaction-primitives.md) lines 675-695.
**Operating doc:** `.claude/orchestrate-roadmap/` (state.json, friction-notes.md, runner-book.md, skill-friction.md).
**Branch convention:** `phase/<id>-<short-name>` (e.g., `phase/1.1-use-disclosure`).
**Worktree convention:** `.claude/worktrees/phase-<id>-<short-name>/`.
**Base branch:** `master`.

---

## Decomposition rationale

The parent roadmap calls out three orthogonal sub-gaps for Disclosure (lines 679-683):

1. **Declarative trigger binding** → `<ShellRegionToggle>` wrapper for the common region-toggle case. JUSTIFIED by line 681: today every consumer rebuilds `<PanelAction icon onClick aria-pressed aria-label>` glue manually. The wrapper bundles those conventions and forwards into a `PanelAction`-shaped node. Mapped to **Phase 1.3**.
2. **Ad-hoc disclosure state** → `useDisclosure` headless hook for show/hide outside Shell regions (drawers, popovers, multi-step wizards). Mapped to **Phase 1.1**.
3. **Mount / visibility policy + transitions** → `<Reveal mountPolicy>` wrapper. Mapped to **Phase 1.2**.

These three sub-gaps are distinct primitives (state machine; mount-policy component; declarative binding) and are NOT collapsible into a single primitive without losing coverage. No design-grounds drops.

DAG: 1.1 → 1.2 → 1.3 (sequential). 1.2 depends on 1.1 (`Reveal` accepts the same `open` semantics that `useDisclosure` produces). 1.3 depends on both (the demo route may pair `ShellRegionToggle` with `Reveal` as a smoke check, and `ShellRegionToggle` reuses `useDisclosure`'s `aria-pressed` conventions where relevant).

### Source-doc references stripped at Phase 0

- **`examples/ide-demo/src/App.tsx:202`** (parent roadmap line 694) — `examples/ide-demo` was DELETED in the prior `e2e-harness-extraction` run (see `.claude/orchestrate-roadmap/e2e-harness-run-archive/`). The demo target is replaced with `examples/starter-workspace` per USER DECISION 4. Logged in `.claude/orchestrate-roadmap/skill-friction.md`.
- **`--shell-duration-fast`, `--shell-easing-standard`** (parent roadmap lines 683, 692) — these names DO NOT exist in this repo. Verified by `grep -rn "shell-duration\|shell-easing" tokens/ src/tokens/` (zero hits). The project's actual motion tokens are `--shell-dur-fast` (0.12s), `--shell-dur-med` (0.18s), `--shell-ease` (`cubic-bezier(0.2, 0.7, 0.3, 1)`), defined in `src/tokens/foundation.css:35-37`. Per USER DECISION 2 the sub-roadmap REUSES these existing tokens; **no new tokens are added**, **no edits to `tokens/foundation.json`**, and **no `pnpm tokens` invocation**. Logged in `.claude/orchestrate-roadmap/skill-friction.md`.

### Hook API decision (USER DECISION 3)

The parent roadmap's proposed `useDisclosure({ id, initial, onChange })` is REJECTED. The project's controlled/uncontrolled convention is `{ value?, defaultValue?, onChange? }` (see `Shell` props at `src/shell/shell.tsx`) and `{ open?, defaultOpen?, onOpenChange? }` is the disclosure-shaped variant most consumers expect. We adopt:

```ts
useDisclosure({
  id?: string;             // SSR-stable id for aria-controls wiring; falls back to React.useId()
  open?: boolean;          // controlled
  defaultOpen?: boolean;   // uncontrolled initial; defaults to false
  onOpenChange?: (open: boolean) => void;
}) => {
  open: boolean;
  show: () => void;
  hide: () => void;
  toggle: () => void;
  getTriggerProps: () => Pick<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-expanded' | 'aria-controls' | 'onClick' | 'type'>;
  getContentProps: () => Pick<React.HTMLAttributes<HTMLElement>, 'id' | 'role' | 'aria-hidden'> & { hidden: boolean };
};
```

---

# Phase 1.1 — `useDisclosure` headless hook

Authors the headless state machine + a11y prop bundler. Mirrors the project's controlled/uncontrolled convention. Foundational to 1.2 and 1.3.

## Files to edit

- `src/disclosure/use-disclosure.ts` — implementation (new).
- `src/disclosure/types.ts` — `UseDisclosureOptions`, `UseDisclosureResult` (new).
- `src/disclosure/index.ts` — module barrel (new).
- `src/index.ts` — append `useDisclosure` value export + types.
- `tests/use-disclosure.test.tsx` — vitest unit covering controlled, uncontrolled, callbacks, `getTriggerProps` / `getContentProps` wiring, Esc-when-used-as-content (when applicable).

## Files NOT to touch

- `src/shell/**` — Shell internals out of scope.
- `src/panel/**` — Panel internals out of scope.
- `src/tokens/**`, `tokens/foundation.json` — no tokens needed (headless hook).
- `examples/**` — no demo wiring in 1.1.
- `tests/e2e-app/**` — no e2e route in 1.1.
- `tsup.config.ts` — `src/index.ts` re-exports the hook from `src/disclosure/`; no new CSS bundle entry needed (headless).

## Design constraints

- HEADLESS — no DOM rendering, no CSS, no styling. State + a11y conventions only.
- Controlled / uncontrolled mirror — accept `open` + `onOpenChange` for controlled, `defaultOpen` for uncontrolled; never write to a controlled `open`.
- `id` defaults to `React.useId()` so `getTriggerProps` / `getContentProps` produce matched `aria-controls` / `id` pairs without ceremony.
- No new UI-lib deps (AGENTS.md:20).
- ADR-0002 type-erasure unaffected (this is a hook, not a registry).
- Esc-to-close semantics live in `getContentProps` so consumers can opt in by spreading; do NOT install a window-level listener inside the hook.

## Shape

```ts
import { useDisclosure } from 'shell-system';

function Drawer() {
  const { getTriggerProps, getContentProps, open } = useDisclosure({ defaultOpen: false });
  return (
    <>
      <button {...getTriggerProps()}>Toggle</button>
      <div {...getContentProps()}>{open ? 'Drawer body' : null}</div>
    </>
  );
}
```

## Verification

- `tests/use-disclosure.test.tsx`:
  - controlled path: `open=true` then `open=false` → `getContentProps().hidden` reflects the prop; internal state never overrides; `onOpenChange` fires on `toggle` / `show` / `hide` even when controlled.
  - uncontrolled path: `defaultOpen=true` → internal state initializes to `true`; `toggle()` flips; `onOpenChange` fires.
  - `getTriggerProps()` returns `aria-expanded` reflecting `open`, `aria-controls` matching `getContentProps().id`, `onClick` that calls `toggle`, `type: 'button'`.
  - `getContentProps()` returns stable `id` (matches the configured / generated id), `hidden: !open`, `aria-hidden: !open`, default `role` undefined (consumers add their own role).
  - Identity stability — `getTriggerProps`, `getContentProps`, `show`, `hide`, `toggle` are stable across renders unless the underlying inputs change (so consumers can pass them to memoized children without identity churn).
- `pnpm run ready` green.

## Probes

```json
{
  "id": "useshell-controlled-uncontrolled-shape",
  "prompt": "Read src/shell/shell.tsx and identify the controlled/uncontrolled pattern Shell uses for `collapsed` / `onCollapsedChange`. Report: which prop names indicate controlled vs uncontrolled, where the source of truth flips between internal state and the prop, and whether Shell fires onCollapsedChange in controlled mode. Output one line: 'PROBE-FINDING: useshell-controlled-uncontrolled-shape — controlled-flag=<prop-name> uncontrolled-default=<prop-name> callback-fires-when-controlled=<yes|no>'."
},
{
  "id": "versioned-storage-options-shape",
  "prompt": "Read src/persistence/use-versioned-storage.ts and report the option-object shape (key names + optional/required). Output one line: 'PROBE-FINDING: versioned-storage-options-shape — options=<{key:type,...}>'."
}
```

---

# Phase 1.2 — `Reveal` component + mount policy (REUSES existing motion tokens)

Authors the mount-policy wrapper that pairs with `useDisclosure`. CONSUMES existing motion tokens; does not author new ones.

## Files to edit

- `src/disclosure/reveal.tsx` — implementation (new).
- `src/disclosure/index.ts` — re-export `Reveal` + `RevealProps`.
- `src/index.ts` — append `Reveal` value export + types.
- `tests/reveal.test.tsx` — vitest covering all 3 mount policies + reduced-motion CSS-text invariant.
- `tests/e2e-app/src/routes/disclosure-hook.tsx` — Playwright-driven smoke route exercising `useDisclosure` with a trigger + content. (Justified here, not in 1.1, because the e2e-app route is added once both the hook and a renderable consumer exist.)
- `tests/e2e-app/src/routes/reveal-mount-policy.tsx` — Playwright-driven route exercising `lazy` / `always` / `unmount` policies; toggles `prefers-reduced-motion` via emulation in the spec.
- `tests/e2e-app/src/App.tsx` — register the two new routes (`/disclosure-hook`, `/reveal-mount-policy`).

## Files NOT to touch

- `src/tokens/**`, `tokens/foundation.json` — **REUSE existing motion tokens only**. Reject parent roadmap's `--shell-duration-fast` / `--shell-easing-standard` names. Per USER DECISION 2, no new tokens, no `pnpm tokens`.
- `src/shell/**`, `src/panel/**` — out of scope.
- `examples/**` — demo wiring lives in 1.3 (starter-workspace) and the e2e route here.
- `tsup.config.ts` — `Reveal` ships as TSX with inline style or a single attribute on the rendered element; no new CSS file. If a small CSS rule is unavoidable, append it to `src/shell/shell.css` (existing bundle entry) rather than adding a new CSS source.

## Design constraints

- `mountPolicy="lazy"` (DEFAULT): mount on first `open=true`; keep mounted thereafter; toggle `hidden` for subsequent hides.
- `mountPolicy="always"`: mount immediately; toggle `hidden` only.
- `mountPolicy="unmount"`: mount when `open=true`, unmount when `open=false`. Subtree fully re-mounts on next show.
- Transition: when `open` flips AND `prefers-reduced-motion: reduce` is NOT active, apply `transition-duration: var(--shell-dur-fast)` and `transition-timing-function: var(--shell-ease)` (consume existing tokens). With reduced motion active, skip the transition (instant show/hide).
- HEADLESS-LEANING — no opinions on the transition property beyond duration/easing; consumers wrap their own animated child if they want height/transform animations. `Reveal` itself toggles `hidden` and orchestrates mount/unmount.
- No new UI-lib deps. No `framer-motion`, no `motion`, no Headless UI Transition.
- jsdom vs Playwright split: per `feedback_jsdom_css_variables.md`, jsdom CANNOT resolve `var(--shell-dur-fast)`. Unit tests assert against CSS-text invariants (i.e., the inline `style` string literally contains `var(--shell-dur-fast)`); Playwright tests assert against `getComputedStyle()` in a real browser.

## Shape

```tsx
import { Reveal, useDisclosure } from 'shell-system';

function Drawer() {
  const { open, getTriggerProps } = useDisclosure();
  return (
    <>
      <button {...getTriggerProps()}>Toggle</button>
      <Reveal open={open} mountPolicy="lazy">
        <div>Expensive subtree</div>
      </Reveal>
    </>
  );
}
```

## Verification

- `tests/reveal.test.tsx`:
  - `mountPolicy="lazy"`: children NOT rendered on first mount with `open=false`; renders on first `open=true`; remains mounted on subsequent `open=false` with `hidden` attribute set.
  - `mountPolicy="always"`: children rendered immediately regardless of `open`; toggles `hidden` attribute.
  - `mountPolicy="unmount"`: children rendered when `open=true`, NOT in the DOM when `open=false`.
  - Reduced motion: with `matchMedia('(prefers-reduced-motion: reduce)')` returning `matches: true`, the rendered element's inline `style` (CSS text) does NOT contain `transition-duration`. Without reduced motion, CSS text DOES contain `var(--shell-dur-fast)` and `var(--shell-ease)` literals. (CSS-text invariant — do NOT use `getComputedStyle` in jsdom.)
  - Identity / re-render: changing `mountPolicy` mid-life does not crash; switching `always` → `unmount` while `open=false` removes children.
- `tests/e2e-app/src/routes/disclosure-hook.tsx` + `tests/e2e-app/src/routes/reveal-mount-policy.tsx` — corresponding Playwright specs (under `tests/e2e-app/e2e/`) drive:
  - `useDisclosure` trigger toggles `aria-expanded`; content `hidden` matches.
  - Each mount policy variant is observable via `page.locator(...)` presence-checks.
  - `prefers-reduced-motion: reduce` emulation via `page.emulateMedia({ reducedMotion: 'reduce' })` confirms `getComputedStyle(el).transitionDuration === '0s'` (or near-equivalent — verify exact value during implementation).
- `pnpm run ready` green; `pnpm --filter e2e-app e2e` green for the new specs.

## Probes

```json
{
  "id": "shell-motion-tokens",
  "prompt": "Read src/tokens/foundation.css and confirm the exact names + values of motion tokens. Output one line: 'PROBE-FINDING: shell-motion-tokens — fast=<name>:<value> med=<name>:<value> ease=<name>:<value>'."
},
{
  "id": "jsdom-var-resolution",
  "prompt": "Search the repo for prior precedent on testing CSS custom-property usage in jsdom. Read tests/ for any vitest that asserts against `var(--shell-...)`. Output one line: 'PROBE-FINDING: jsdom-var-resolution — precedent=<file>:<line> approach=<css-text|computed-style|other>'. Default if no precedent: report 'PROBE-FINDING: jsdom-var-resolution — precedent=none approach=css-text-invariant per global memory feedback_jsdom_css_variables.md'."
}
```

---

# Phase 1.3 — `ShellRegionToggle` + `examples/starter-workspace` wiring

Authors the declarative region-toggle wrapper. Consumes ambient `useShell()`. Adds one region-toggle button to `examples/starter-workspace/src/App.tsx` and an e2e route.

## Files to edit

- `src/disclosure/shell-region-toggle.tsx` — implementation (new).
- `src/disclosure/index.ts` — re-export `ShellRegionToggle` + `ShellRegionToggleProps`.
- `src/index.ts` — append `ShellRegionToggle` value export + types.
- `tests/shell-region-toggle.test.tsx` — vitest covering all 5 region keys, `aria-pressed` semantics, icon default, label requirement, ambient `useShell()` integration (using a `<Shell>` test wrapper).
- `tests/e2e-app/src/routes/region-toggle.tsx` — Playwright-driven route mounting a `<Shell>` with `<ShellRegionToggle region="right" label="Toggle right">` inside a panel header.
- `tests/e2e-app/src/App.tsx` — register `/region-toggle` route.
- `examples/starter-workspace/src/App.tsx` — add ONE region-toggle button using `<ShellRegionToggle>` to demonstrate the primitive in a consumer app. **Minimal demonstration only — do NOT redesign the starter.** Place it in a sensible panel header action slot (Toolbar or a panel's `actions` slot — choose during impl).

## Files NOT to touch

- `src/shell/shell.tsx` internals — `ShellRegionToggle` CONSUMES ambient `useShell()`; it must not import private context or modify Shell.
- `src/tokens/**`, `tokens/foundation.json` — no tokens needed (composes existing PanelAction + icons).
- `tsup.config.ts` — no new CSS file.
- Other example apps — `examples/starter-workspace` is the only demo target (the parent roadmap's `examples/ide-demo` target is STALE; see Decomposition rationale).

## Design constraints

- API: `<ShellRegionToggle region label icon? collapsedIcon?>`. `region` is the 5-key `ShellRegion` union (`'top' | 'left' | 'right' | 'bottom' | 'footer'`). `label` is REQUIRED (it becomes `aria-label`). `icon` defaults to a chevron from `src/icons/` (`ChevronRight` when expanded, `ChevronDown` when collapsed) so the visible affordance follows state without a consumer passing both icons; consumers can override with a single `icon` or a `collapsedIcon` / `icon` pair.
- Composes: `useShell()` (existing) + `PanelAction` shape (existing) + an icon from `src/icons/` (existing). The rendered element IS a `PanelAction`-shaped button so it slots into `Panel.Header actions` cleanly.
- `aria-pressed` reflects `!useShell().collapsed[region]` (pressed = region visible). `onClick` calls `useShell().toggle(region)`.
- HEADLESS-LEANING — no opinions on size beyond what `PanelAction` already provides via tokens.
- No new UI-lib deps. No registry boundary (ADR-0002 unaffected).
- Internally calls `useShell()` — must be rendered inside a `<Shell>` subtree. Document this in JSDoc and assert in unit tests via the existing `useShell` error path.

## Shape

```tsx
import { ShellRegionToggle } from 'shell-system';
import { Gear } from 'shell-system';

<Panel.Header
  title="Settings"
  actions={<ShellRegionToggle region="right" label="Toggle settings" icon={<Gear />} />}
/>
```

## Verification

- `tests/shell-region-toggle.test.tsx`:
  - All 5 region keys: `region="top" | "left" | "right" | "bottom" | "footer"` — each toggles the corresponding `useShell().collapsed[region]` value via `toggle(region)`.
  - `aria-pressed`: TRUE when region is visible (`!collapsed[region]`); FALSE when collapsed.
  - `aria-label`: equals the `label` prop (PanelAction is icon-only → `aria-label` is required).
  - Default icon: when `icon` and `collapsedIcon` are both omitted, the rendered element contains an SVG (the chevron); `collapsed=true` and `collapsed=false` render different default icons (smoke check that state drives the icon).
  - Label-required type test: TS-level — `<ShellRegionToggle region="right" />` (no label) fails to compile. Optional: add a `// @ts-expect-error` test case.
  - Out-of-Shell error: rendering `<ShellRegionToggle region="right" label="x" />` WITHOUT a `<Shell>` ancestor throws the same `useShell / Shell.* must be used inside <Shell>` error that `useShell()` already throws.
- `tests/e2e-app/src/routes/region-toggle.tsx` — Playwright drives the button; asserts the right region collapses + `aria-pressed` flips.
- `examples/starter-workspace`: Playwright smoke against `pnpm --filter starter-workspace dev` confirms the new button renders and toggling collapses the targeted region. (If starter-workspace's existing e2e suite already mounts the app, append a single test; do not author a new spec file unless required.)
- `pnpm run ready` green; `pnpm --filter e2e-app e2e` green; `pnpm --filter starter-workspace e2e` green.

## Probes

```json
{
  "id": "panel-action-prop-shape",
  "prompt": "Read src/panel/panel-action.tsx and report the public prop shape (props, defaults, required vs optional, what aria-label discipline is enforced). Output one line: 'PROBE-FINDING: panel-action-prop-shape — props=<list> required=<list> aria-label-required=<yes|no>'."
},
{
  "id": "icons-import-convention",
  "prompt": "Read src/icons/index.ts and src/icons/icons.tsx and report (a) the exact named exports for ChevronDown and ChevronRight, (b) whether they accept a size or color prop or default to currentColor. Output one line: 'PROBE-FINDING: icons-import-convention — exports=<list> color=<currentColor|prop> size=<token|prop|fixed>'."
}
```

---

## Phase Map (DAG summary)

| Phase | Title | Deps | Worktree | Branch |
|-------|-------|------|----------|--------|
| 1.1 | `useDisclosure` headless hook | — | `.claude/worktrees/phase-1.1-use-disclosure/` | `phase/1.1-use-disclosure` |
| 1.2 | `Reveal` component + mount policy | 1.1 | `.claude/worktrees/phase-1.2-reveal-mount-policy/` | `phase/1.2-reveal-mount-policy` |
| 1.3 | `ShellRegionToggle` + starter-workspace wiring | 1.1, 1.2 | `.claude/worktrees/phase-1.3-shell-region-toggle/` | `phase/1.3-shell-region-toggle` |
