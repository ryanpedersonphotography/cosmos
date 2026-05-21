# shell-system roadmap

Forward-looking work that's known and scoped but not yet pulled into a PR. Kept short on purpose — anything that grows past one bullet should move into an issue.

## Style axis — token-coverage breadth

The five built-in styles (Voyager / Nautilus / Meadow / Observatory / Lantern) cover the sharp×dense / sharp×airy / soft×dense / soft×airy / balanced matrix at ~8-11 tokens each (radii, header/toolbar dimensions, panel-header padding, typography weight + tracking, opacity, divider thickness). When the catalog grows beyond five, or a sixth style is scoped for a distinct use case, consider extending overrides to the primitives currently sharing baseline tokens across all five styles:

- Splitter handle thickness (`--shell-size-handle`, `--shell-size-handle-hit`)
- Panel body padding (`--shell-pad-md` consumer)
- Tab-group geometry (`--shell-pad-chip`)
- Status bar and tab heights (`--shell-size-status`)
- Motion durations (`--shell-dur-fast`, `--shell-dur-med`)

Adding a sixth style is mechanical: append one `[name, intent]` entry to `STYLE_BUILDS` in `scripts/build-tokens.mjs`, create `tokens/styles/<name>.json`, run `pnpm tokens`. The content invariants in `tests/architecture-invariants.test.ts` keep new styles from accidentally drifting into color territory.

## Component-semantic color tokens (deferred)

`panel-bg`, `panel-header-bg`, `panel-body-bg` etc. as their own layer — currently panels consume `--shell-bg-1-color` (container), `--shell-bg-2-color` (body), `--shell-bg-3-color` (header) directly. Adding a component-semantic layer would let consumers re-skin panels without touching the theme palette. Cross-cuts the theme axis and would re-open the `*-color` cascade pattern; worth its own Plan-mode session before starting.

## Multi-axis selector strategy (when adding a 3rd color axis)

Under the 2026-05 refactor, all three appearance classes live on the same element and theme × mode emits a single compound selector per combination (`.shell-theme-X.shell-mode-Y`). A third independent color axis would push this to one three-way compound per cell of the matrix. Pick the layout strategy before implementing the third axis — the choice constrains the JSON layout and the build's source-merge ordering.

## Publish to npm

Currently `private: true`, `UNLICENSED`. Pre-reqs: pick a license, scope the package name, set up semver discipline, add `publishConfig.access`, decide on the release flow (manual `pnpm publish` vs. CI). Wait until there's a second real consumer outside this workspace.

## Multi-phase initiatives

Larger scoped initiatives that don't fit the one-bullet style live in their own files:

- **[Interaction-primitives roadmap](./docs/roadmap-interaction-primitives.md)** — six-phase plan for tool-aware right-click context menus (`<Panel.ContextMenu>` seam + `usePanelContextMenu` hook), in-place panel reconfiguration (`replaceDockPanel`), versioned persistence (`useVersionedStorage`), originally landed with an end-to-end demonstration in `examples/story-workspace`. **Completed**; the story-workspace demo was subsequently retired by the e2e-harness-extraction run — the spec assertions migrated byte-identical into `tests/e2e-app/e2e/`. Each phase shipped on its own branch.
