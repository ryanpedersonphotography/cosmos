# shell-system roadmap

Forward-looking work that's known and scoped but not yet pulled into a PR. Kept short on purpose — anything that grows past one bullet should move into an issue.

## Style axis breadth

Manhattan and SoHo prove the style-axis seam works but only touch ~7 tokens (radii, header/toolbar dimensions, panel-header padding, typography weight + tracking, opacity). When a third style is scoped (likely Tokyo = dense + soft or Brooklyn = airy + sharp — the unclaimed quadrants in `README.md`'s style-intent matrix), consider extending overrides to:

- Splitter handle thickness (`--shell-size-handle`, `--shell-size-handle-hit`)
- Panel body padding (`--shell-pad-md` consumer)
- Tab-group geometry (`--shell-size-tab-height`, `--shell-pad-chip`)
- Divider weight (`--shell-divider-size`)

These primitives currently consume baseline tokens that aren't style-axis-overridden, so they look identical across Manhattan / SoHo. That's fine while two styles is the surface, but a third style would benefit from broader coverage so consumers feel a clear delta beyond just header height + radius.

## Component-semantic color tokens (deferred)

`panel-bg`, `panel-header-bg`, `panel-body-bg` etc. as their own layer — currently panels consume `--shell-bg-1-color` (container), `--shell-bg-2-color` (body), `--shell-bg-3-color` (header) directly. Adding a component-semantic layer would let consumers re-skin panels without touching the theme palette. Cross-cuts the theme axis and would re-open the `*-color` cascade pattern; worth its own Plan-mode session before starting.

## Multi-axis selector strategy (when adding a 3rd color axis)

The current `theme × mode` compound emits 3 selectors per combination to support split-across-ancestors application. A third independent color axis would push this to 7+ selectors per compound. See ARCHITECTURE.md §3.4 "Selector cost at N axes" for the two documented mitigations. Pick before implementing the third axis — the choice constrains the JSON layout.

## Publish to npm

Currently `private: true`, `UNLICENSED`. Pre-reqs: pick a license, scope the package name, set up semver discipline, add `publishConfig.access`, decide on the release flow (manual `pnpm publish` vs. CI). Wait until there's a second real consumer outside this workspace.
