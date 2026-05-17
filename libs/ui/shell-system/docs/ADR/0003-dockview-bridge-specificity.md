# ADR-0003: DockView theme bridge specificity

- **Status:** Accepted
- **Date:** 2026-05

## Context

`shell-system` wraps `dockview-react` (v6.x) for tabbed/dockable panel UI. The library must theme DockView to match the shell's `--shell-*` design tokens — without this, DockView paints with its own hardcoded colors and the docked surface looks visually disconnected from the rest of the app.

DockView v6.x bakes a `dockview-theme-abyss` class onto its internal `.dv-shell` element regardless of any theme prop passed in. That class sets every `--dv-*` variable to hardcoded dark colors at a scope CLOSER to the tab strip than any wrapper class shell-system can apply.

A naive bridge (`.shell-dockview-theme { --dv-*: var(--shell-*); }`) gets shadowed by the closer scope: tabs render dark even in light mode.

## Decision

Use a compound-selector bridge in `src/tokens/dockview-theme.css`:

```css
.shell-dockview-theme,
.shell-dockview-theme [class*='dockview-theme-'] {
  --dv-paneview-active-outline-color: var(--shell-accent-color);
  /* … all --dv-* mappings … */
}
```

The first selector is the wrapper itself `(0,1,0)`; the second selector matches any descendant whose class name contains `dockview-theme-` `(0,2,0)` — class+class, which beats DockView's `.dockview-theme-abyss` `(0,1,0)` at the closer scope.

`<DockSurface>` applies `.shell-dockview-theme` to the wrapper div by default. The `dockviewTokenBridge={false}` prop opt-out removes the class for consumers who want a real `DockviewTheme` object's CSS variables/colors to actually paint.

## Consequences

**Positive:**
- The bridge survives DockView's internal class application without monkey-patching, `!important`, or a fork
- The `[class*='dockview-theme-']` substring selector covers every built-in DockView theme class (abyss, dark, light, vs, dracula, nord, monokai, …) — robust if DockView swaps its internal default
- Re-theming the shell (overriding `--shell-*` tokens) automatically re-themes DockView with no extra wiring
- The opt-out (`dockviewTokenBridge={false}`) gives consumers a documented escape hatch when they want DockView's own theme objects to win

**Negative:**
- The compound selector looks redundant to readers who don't know about DockView's class baking — the bridge file's header comment + this ADR exist to defuse that
- The bridge couples to a DockView implementation detail (the `dockview-theme-*` class naming convention). If DockView changes that convention in a major version, the bridge needs updating
- The `dockviewTokenBridge={false}` prop adds a small public-API surface that consumers must learn

## Alternatives considered

- **`!important` on every bridge variable** (`--dv-tab-color: var(--shell-fg-color) !important`). Rejected: CSS custom properties don't respect `!important` for cascade priority the way regular declarations do; even if it worked, it would make consumer overrides impossible.
- **Monkey-patch DockView's class application** (mutate the DOM after mount to strip its theme class). Rejected: fragile, fights React reconciliation, breaks if DockView re-renders or renders late.
- **Fork dockview-react** to remove the class baking. Rejected: maintenance gravity, lose upstream improvements, fork divergence is a long-term tax.
- **Single-selector bridge with a higher specificity** (e.g. `.shell-dock-surface .dv-shell { … }`). Rejected: less robust than the substring selector — targets a structural element, not the class doing the overriding. If DockView nests deeper or renames `.dv-shell`, the substring selector still matches.

## Upgrade procedure

When bumping `dockview-react`:
1. Run `pnpm ready` — the dock-surface tests will catch most regressions
2. Manually toggle the harness `styles` route (`tests/e2e-app/src/routes/styles.tsx`) into light mode and inspect the tab strip's computed `background-color`. It should resolve to `hsl(var(--shell-bg-2))`, not DockView's `#1c1c2a`. If DockView renamed its theme class, the substring selector may need updating.
3. Re-verify the `dockviewTokenBridge={false}` opt-out paints DockView's own colors when a `DockviewTheme` object is passed.

## References

- `src/tokens/dockview-theme.css` — the bridge declaration with inline rationale
- `src/dock-surface/dock-surface.tsx` — `dockviewTokenBridge` prop + JSDoc explaining the cross-effect
- `tests/dock-surface.test.tsx` — pass-through proof for the theme prop and the bridge opt-out class behavior
- `ARCHITECTURE.md` §"Dockview-theme bridge specificity" — the upgrade-time gotcha note
