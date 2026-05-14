# Playwright coverage roadmap

The current `smoke.spec.ts` is intentionally minimal — five tests covering golden-path render only. As the seam work in `/root/.claude/plans/are-you-able-to-misty-petal.md` lands, expand coverage in this order:

## Tier 1 — Smoke (current)

- Demo boots, Shell root visible
- All six Shell regions render
- Toolbar items are focusable
- DockSurface tabs render
- Splitter handles expose ARIA separator role

Goal: catch demo-broken regressions in CI in under 10 seconds.

## Tier 2 — Full E2E (add after Phase C/D/E land)

Controlled-prop verification:

- Drag a Splitter handle 50 px right → `onPositionChange` is invoked → DOM reflects new size
- Resize a SplitSurface pane → `onLayoutChange` fires with new fractions → reload restores them
- Reorder DockSurface tabs → `onLayoutChange` fires → `api.toJSON()` matches the controlled `layout` prop

Mode lifecycle:

- Switch from `code` → `focus` mode → previous `onExit` called once before next `onEnter`
- `pomodoro` mode `onEnter` starts the timer (consumer code) → tab title updates
- Switching out of `pomodoro` fires `onExit` and clears the timer

Persistence:

- Resize edges; reload; assert sizes restored from localStorage
- Corrupt the localStorage key with non-JSON; reload; assert fallback used and no crash
- Storage quota error → console.warn fires, in-memory state still works

Accessibility:

- Tab through every Toolbar.Item; focus ring visible
- Splitter handles support Arrow / Home / End per ARIA APG
- `reduce-motion` media query disables animations

Target: ~10–15 tests, ~5 second run.

## Tier 3 — Visual regression (add after API stabilizes)

Once the seam contract is locked, add screenshot snapshots for:

- Default `code` mode (full demo)
- `focus` mode (collapsed edges)
- `pomodoro` mode (timer visible)
- Dragging state (mid-resize, handle highlighted)
- Each Toolbar tone variant
- Each Panel tone variant
- Dark theme (when added)

Use `expect(page).toHaveScreenshot()` with `maxDiffPixels: 100` to absorb font-rendering noise. Commit baselines to `e2e/__screenshots__/`. Update via `pnpm e2e --update-snapshots`.

## Tier 4 — Cross-browser (add once Tier 3 is stable)

Currently only Chromium runs. Add the `webkit` and `firefox` projects to `playwright.config.ts`. Webkit is the long pole; expect tab-focus and CSS-grid differences.

## Running

```sh
# from examples/ide-demo
pnpm e2e              # headless run
pnpm e2e --ui         # interactive trace viewer
pnpm e2e --debug      # step through with inspector
pnpm e2e --headed     # watch in a real browser window
```

From the repo root: `pnpm --filter ide-demo e2e`.
