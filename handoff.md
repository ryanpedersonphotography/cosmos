**Status:** Token v2 refactor ready to begin. All prerequisite work (Storybook platform, token linting, strict enforcement, Sheet migration) is complete.
**Last updated:** 2026-05-24

## Goal

Refactor `libs/ui/shell-system` tokens from flat `--shell-*` naming to a layered `ref → system → domain → component` architecture. Add Solarized light theme + locked DockSurface mode as the first v2 consumers. Migration via backward-compatible aliases — builds never break.

## Where things stand

### Completed (this session)

- **Codex fix application** — 4 actionable Storybook fixes (Vitest filter, composition play functions, pseudo-states addon, implicitDependencies)
- **DockSurface crash fix** — try/catch on all 3 `fromJSON()` call sites with `api.clear()` fallback
- **Commands story fix** — `commands.map` → `Object.values()`, inline command → module-level const for StrictMode safety
- **Shell vNext stories** — 8 stories with production-like fixtures, `ShellRegionToggle`, proper `Panel.Header actions`, no hardcoded theme classes
- **ActiveView stories** — 3 stories for focus module (Default, Controlled, Themed) + MDX doc
- **TreeView vNext stories** — 6 stories (Default, Expanded, DeepNested, Empty, KeyboardNav, Themed) + fixtures + MDX doc
- **IDE Workspace composition** — 4 stories (Default, ToggleBottomPanel, FocusedWriting, Themed) using real tools in DockSurface
- **`!autodocs` enforcement** — all 21+ vNext story files tagged, AGENTS.md updated with MDX doc requirement
- **Token linting Phase 1** — `check-shell-tokens.mjs` catches unknown `var(--shell-*)` references, baseline-aware, self-test mode
- **Token linting Phase 2/3** — `check-token-strict.mjs` catches raw colors, font, radius, z-index in component CSS/TSX
- **Token cleanup** — 31 → 0 baseline (21 renames, destructive-color promoted, icon-size allow-listed)
- **Strict violations fixed** — 10 raw values tokenized (backdrop → scrim-color, space-as-radius → radius-popup, raw hex → status tokens, raw font-size → text-xs)
- **New tokens added** — `--shell-radius-popup` (5 style variants), `--shell-toast-elevation`, `--shell-destructive` + `--shell-destructive-color`
- **Sheet primitive migrated** — 7 source files from standalone, import fix, token fix, 7 stories, MDX doc, barrel export
- **`/shell-plan` skill** — `.claude/skills/shell-plan/SKILL.md` enforces phase gates
- **vNext Shell Workflow Guardrail** — added to CLAUDE.md

### On-disk artifacts

- `.claude/skills/shell-plan/SKILL.md` — shell planning skill
- `libs/ui/shell-system/scripts/check-shell-tokens.mjs` — Phase 1 token lint
- `libs/ui/shell-system/scripts/check-token-strict.mjs` — Phase 2/3 strict lint
- `libs/ui/shell-system/scripts/extract-token-names.mjs` — token manifest generator
- `libs/ui/shell-system/src/tokens/token-names.json` — 155 token manifest
- `libs/ui/shell-system/src/tokens/token-lint-baseline.json` — empty (clean)
- `libs/ui/shell-system/src/tokens/token-strict-baseline.json` — empty (clean)
- `libs/ui/shell-system/src/tokens/token-cleanup-plan.md` — completed cleanup record
- `docs/vnext-storybook-contract.md` — vNext spec (14 sections)
- `apps/storybook-host/src/compositions/ide-workspace.stories.tsx` — VS Code composition
- `apps/storybook-host/src/compositions/ide-workspace.fixtures.tsx` — composition fixtures
- Memory files at `.claude/projects/-Users-ryanpederson-Cosmos-cosmos/memory/`

## Resume instructions

1. Read this handoff
2. Execute the Token v2 refactor plan below, phase by phase
3. Start with: "Execute Phase 0 and Phase 1 only, then stop and show me the generated v1 → v2 mapping before modifying the build pipeline."

---

# Token v2 Refactor Plan (13 phases)

## Phase 0 — Baseline and Safety

1. Confirm repo state: `git status --short`
2. Create branch: `git checkout -b token-v2-refactor`
3. Read scripts: `cat package.json`, `cat nx.json`, `cat libs/ui/shell-system/project.json`
4. Run baseline: `pnpm tokens`, `pnpm nx check-tokens shell-system`, `pnpm nx check-tokens-strict shell-system`, `pnpm nx build shell-system`, `pnpm nx build-storybook storybook-host`
5. Capture token usage: `grep -r "var(--shell-" libs/ apps/ --include="*.css" --include="*.tsx" --include="*.ts" | grep -v node_modules | wc -l`

**Gate:** all baseline commands pass, token usage count documented.

## Phase 1 — Generate v1 → v2 Mapping

Create `libs/ui/shell-system/tokens/token-v2-mapping.json` with every v1 token mapped to its v2 name, layer, type, and source.

Read these files first:
```
libs/ui/shell-system/src/tokens/token-names.json (155 current tokens)
libs/ui/shell-system/tokens/foundation.json
libs/ui/shell-system/tokens/color-aliases.json
libs/ui/shell-system/tokens/components.json
libs/ui/shell-system/tokens/themes/default/dark.json
libs/ui/shell-system/tokens/themes/default/light.json
libs/ui/shell-system/tokens/themes/ocean/dark.json
libs/ui/shell-system/tokens/themes/ocean/light.json
libs/ui/shell-system/tokens/styles/voyager.json
libs/ui/shell-system/tokens/styles/nautilus.json
libs/ui/shell-system/tokens/styles/meadow.json
libs/ui/shell-system/tokens/styles/lantern.json
libs/ui/shell-system/tokens/styles/observatory.json
```

Naming rule: `--shell-{layer}-{domain}-{property}-{role}-{state?}`

Layers: `ref`, `system`, `domain`, `component`

Domains: `workbench`, `surface`, `panel`, `toolbar`, `dock`, `split`, `splitter`, `dialog`, `sheet`, `toast`, `tooltip`, `icon`, `focus`, `motion`, `shadow`, `typography`, `spacing`, `radius`

**Gate:** every v1 token has exactly one v2 target. No files changed yet.

## Phase 2 — Update Build Pipeline

Files:
```
libs/ui/shell-system/scripts/build-tokens.mjs
libs/ui/shell-system/scripts/extract-token-names.mjs
libs/ui/shell-system/scripts/check-shell-tokens.mjs
libs/ui/shell-system/scripts/check-token-strict.mjs
```

Tasks:
- Support `$value`/`$type` DTCG format in source JSONs
- Add backward-compatible alias generation from `token-v2-mapping.json`
- Alias output: `--shell-old-name: var(--shell-new-name);`
- Update manifest to distinguish `v2`, `compat`, `deprecated`
- Lint scripts accept both v1 aliases and v2 tokens

**Gate:** token build succeeds, generated CSS includes v2 tokens + v1 aliases, existing components work without edits.

## Phase 3 — Rewrite Token Source JSONs

Files: all 12 token source JSONs listed in Phase 1.

Tasks:
- Move raw primitives into `ref` layer
- Move semantic aliases into `system` layer
- Move shell/workbench tokens into `domain` layer
- Move component-specific tokens into `component` layer
- Replace `color-aliases.json` with system/domain definitions
- Preserve all existing visual values — structural change only

**Gate:** build emits same effective values, v1 aliases still resolve.

## Phase 4 — Add Solarized Light Theme

New file: `libs/ui/shell-system/tokens/themes/solarized/light.json`

Solarized palette (from Dockview's built-in):
```
base3:  #fdf6e3 → 44 87% 94% (bg-0)
base2:  #eee8d5 → 44 54% 85% (bg-1)
base01: #586e75 → 194 15% 40% (fg)
blue:   #268bd2 → 205 70% 49% (accent)
```

Plus workbench overrides: `spacing-padding: 10px`, `group-radius: 8px`.

Register in build pipeline. Add generated `solarized-light.css`.

**Gate:** Solarized generates, doesn't break default/ocean, works with all 5 styles.

## Phase 5 — Update Dockview Workbench Bridge

File: `libs/ui/shell-system/src/tokens/dockview-theme.css`

Replace direct shell token references with workbench/domain tokens:
```css
--dv-group-view-background-color: var(--shell-domain-workbench-panel-bg);
--dv-tabs-and-actions-container-background-color: var(--shell-domain-workbench-tabbar-bg);
```

Add spaced geometry rules gated on `workbench-group-radius`.

**Gate:** Dockview renders correctly under default, ocean, and solarized.

## Phase 6 — Regenerate Token Outputs

Run `pnpm tokens`. Review diffs. Confirm: v2 tokens present, v1 aliases present, manifest regenerated, re-running produces no diff.

## Phase 7 — Migrate Component CSS (14 files)

Migration order:
1. preset.css → 2. shell.css → 3. dock-surface.css → 4. split-surface.css → 5. splitter.css → 6. panel.css → 7. panel-context-menu-default.css → 8. toolbar.css → 9. dialog.css → 10. sheet.css → 11. toaster.css → 12. tooltip.css → 13. icons.css → 14. add-tool-menu.css

Use `token-v2-mapping.json` for replacements. Build/lint after each small group.

## Phase 8 — Migrate TSX Inline Tokens (7 files)

```
icons.tsx, toaster.tsx, dialog.tsx, sheet.tsx, tooltip.tsx, splitter.tsx, shell.tsx
```

Replace inline `var(--shell-*)` references with v2 names.

## Phase 9 — Migrate External Consumers (14 files)

Libraries first, apps last:
```
libs/tool/beat-board, command-console, markdown-preview, node-map, notes-scratchpad, prose-editor
libs/ui/card, drop-slot, kanban-board
apps/world-builder-edition
```

## Phase 10 — Update Storybook Foundations (10 files)

Update token docs, theme fixtures, add Solarized to globals, update verification stories.

## Phase 11 — Config Integration

Ensure token build is part of NX lifecycle, cache inputs include token sources, Storybook depends on generated tokens.

## Phase 12 — Tighten Lints

Strict mode fails on internal v1 usage. External compat aliases remain.

---

## Decisions awaiting user

- **DockSurface locked mode:** implement alongside token v2 or separate PR?
- **Watermark component:** implement alongside locked mode or separate?
- **v1 alias removal timeline:** when to deprecate and eventually remove backward-compat aliases?

## Friction / lessons

- See `.claude/orchestrate-cosmos/friction-notes.md` for prior friction
- Shell-system-expert MCP should be consulted before all shell primitive work
- Never hardcode theme classes on Shell — CosmosStoryProvider handles theming
- Use `ShellRegionToggle` for toggles, not hand-rolled buttons
- Token additions require: SD source JSON + `pnpm tokens` + manifest regeneration + lint check
- Composition stories must not invent shell behavior inline — see `/shell-plan` skill
- The baseline must only shrink — do not add new baseline entries without approval

## Status snapshot

```
phase: token-v2-refactor-ready
branch: master (create token-v2-refactor before starting)
token-count: 155 (v1)
token-lint-phase1: clean (0 errors, 0 baseline)
token-lint-strict: clean (0 errors, 0 baseline)
storybook-build: passing
shell-system-build: passing
stories-total: ~104 (23 components, 97+ stories, 13 docs)
sheet-migrated: yes
solarized-theme: not yet (Phase 4)
locked-dock-mode: not yet (separate from token work)
watermark-component: not yet
plan-file: this handoff
memory: .claude/projects/-Users-ryanpederson-Cosmos-cosmos/memory/
```
