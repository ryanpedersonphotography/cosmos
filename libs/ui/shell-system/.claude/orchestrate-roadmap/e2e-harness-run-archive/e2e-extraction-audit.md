# e2e-extraction audit — per-spec triage

**Date:** 2026-05-17
**Branch:** master @ `eac635c`
**Auditor:** Claude (pre-`/orchestrate-roadmap` scaffold)
**Scope:** Triage 14 e2e specs across `examples/{ide-demo, story-workspace, db-explorer}/e2e/`. `examples/starter-workspace/e2e/smoke.spec.ts` is OUT of scope (canonical minimal-consumer reference, untouched).

## Disposition summary

| Bucket | Count | Specs |
|---|---|---|
| **MIGRATE** to harness | 11 | ide-demo: dock-surface-replace, icons, panel-context-menu, styles, themes, tool-catalog · story-workspace: context-menu, corruption-recovery, empty-panel, story-switcher, workspace-shapes |
| **DELETE** (pure demo polish, covered elsewhere) | 3 | ide-demo/smoke, story-workspace/smoke, db-explorer/smoke |
| **MOVE-TO-VITEST** | 0 | — |

This matches the handoff's working assumption almost exactly (~10 migrate / ~3 delete / 0–2 vitest).

## Per-spec triage

### ide-demo/e2e/ (7 specs)

| Spec | LOC | Disposition | Rationale |
|---|---|---|---|
| `dock-surface-replace.spec.ts` | 85 | **MIGRATE** | Tests `replaceDockPanel` library helper (same-component + different-component branches, tab-position invariant). Drives toolbar buttons (`Update editor params`, `Replace welcome with outline`) wired specifically to exercise this. Harness route must mount a 3-tab dockview with editor + outline tools + the two driver buttons. |
| `icons.spec.ts` | 122 | **MIGRATE** | Tests Phase 1.1 icon primitives: `<svg class="shell-icon">` rendering in panel headers + actions, computed `width` resolving `--shell-icon-size` → `--shell-space-16`, `currentColor` end-to-end via parent `color` mutation. **Not vitest-eligible** per `feedback_jsdom_css_variables.md` (jsdom can't compute `var()` substitutions or `currentColor` inheritance). Harness route must mount the migrated icon consumers (Files / Inspector / Outline / Console headers + Refresh / Clear console / New file action buttons). |
| `panel-context-menu.spec.ts` | 128 | **MIGRATE** | Tests `<Panel.ContextMenu.Default>` library primitive: chrome render, theme cascade (non-transparent `--shell-bg-2-color`), keyboard nav (Arrow / Home / End / wrap), submenu expansion + Escape dismissal, outside-click dismissal. Harness route mounts the outline panel in Shell.Right with its default context-menu wiring. |
| `smoke.spec.ts` | 97 | **DELETE** | Per handoff working assumption: "only tests 'the demo app boots and looks reasonable'." Its unique library invariants (six Shell regions, splitter ARIA, dock-tabs render) are implicitly covered by other migrated specs (panel-context-menu mounts Shell.Right; dock-surface-replace mounts a 3-tab dock; styles.spec requires panel-headers to exist). Its 5-style smoke loop is fully covered by `styles.spec.ts` with more detail. |
| `styles.spec.ts` | 254 | **MIGRATE** | Comprehensive style-axis test: 5 styles × computed measurements (panel-header height/padding/weight, toolbar-item radius/padding, toolbar height) + counter-direction sanity matrix + triple-axis composition (style × theme × mode). Pure library-feature test. Harness route needs toolbar with `Set style {voyager,nautilus,meadow,observatory,lantern}` + `Set theme {default,ocean}` + `Set mode {dark,light}` buttons. |
| `themes.spec.ts` | 150 | **MIGRATE** | 4-combo theme × mode test: computed `bg-1`/`bg-2`/`bg-3` token resolution + panel surface mapping (panel→bg-1, body→bg-2, header→bg-3). Tests both `<html class=…>` SSR pattern AND `<Shell className=…>` canonical demo pattern. Harness route needs same toolbar wiring as `styles.spec.ts` (consolidate). |
| `tool-catalog.spec.ts` | 66 | **MIGRATE** | Tests `createToolRegistry + composeRegistries + AddToolMenu + brainstorm mode`. Drives `Brainstorm`/`Add tool`/`Hierarchical (Tree)` buttons. Harness route needs: tool registry with Node Map + Welcome + at least one configuration, mode-switcher with brainstorm, AddToolMenu mounted. |

### story-workspace/e2e/ (6 specs)

| Spec | LOC | Disposition | Rationale |
|---|---|---|---|
| `context-menu.spec.ts` | 185 | **MIGRATE** | Phase 5a `<Panel.ContextMenu>` wiring with **sync + async resolver** + per-tool descriptor `contextMenu`. Heavily story-workspace-specific (Outline / Characters / Stories panels, `STORIES` registry, custom-event dispatch for action recording). Harness route must reconstruct: Outline panel (sync items), Characters panel (sync items), Stories panel (async Promise resolver), `story-workspace:tool-action` custom-event wiring. |
| `corruption-recovery.spec.ts` | 128 | **MIGRATE** | Phase 5c `useStoryLayout` corruption-fallback contract: corrupt JSON, malformed envelope, future-version envelope all fall back without crash + warn diagnostic survives. Tests `useVersionedStorage` primitive. Harness route needs `useStoryLayout` wired with 3+ stories (lab-notebook, gilded-cage, undelivered). |
| `empty-panel.spec.ts` | 154 | **MIGRATE** | Phase 5b empty-panel placeholder + `replaceDockPanel` via chooser, AddToolMenu integration, tab-position preservation. Harness route must mount: empty-panel placeholder in a dock group, AddToolMenu chooser flow, registry with empty-panel excluded from picks. |
| `smoke.spec.ts` | 48 | **DELETE** | Mostly demo polish: 4 mode buttons (`✎ Draft`/`☱ Outline`/`✦ Brainstorm`/`✓ Review`), brainstorm-attaches-mindmap, story switcher reflects active id, editor typing → word-count. Story-switcher coverage is more thorough in `story-switcher.spec.ts`; mindmap-attachment and word-count are demo-specific behaviors not library features. |
| `story-switcher.spec.ts` | 218 | **MIGRATE** | Phase 5c story switcher + per-story `useVersionedStorage` persistence + **v1 → v2 migration** exercising the migrator end-to-end. Core library-primitive test. Harness route needs story switcher with 3 stories + dockview-backed layout + the use-story-layout hook wired with the actual migrator. |
| `workspace-shapes.spec.ts` | 130 | **MIGRATE** | Phase 5d mixed-substrate shapes — dockview vs traditional CSS-grid. Proves both substrates pick up the same tokenized theme, the registry serves both, and shape-flips preserve story+mode state. Harness route needs both substrates available behind a `shape-switcher` toolbar. |

### db-explorer/e2e/ (1 spec)

| Spec | LOC | Disposition | Rationale |
|---|---|---|---|
| `smoke.spec.ts` | 56 | **DELETE** | Pure demo-specific: `TableViewer`/`ResultsGrid`/`QueryEditor`/`SchemaTree` are db-explorer tools (NOT library primitives). The library features it exercises (Shell.Bottom/Center regions, mode switching, toolbar) are covered by ide-demo and story-workspace migrations. Once db-explorer app is deleted, this spec has no host. |

## Notes for the harness scaffolder (Phase 0 input)

The harness needs to mount the following library surface across its routes. Suggested route layout — the scaffolder may re-decompose:

| Harness route | Library surface needed | Specs hosted |
|---|---|---|
| `/dock-replace` | DockSurface + 3 tabs (welcome + editor + outline tools) + 2 driver buttons (`Update editor params`, `Replace welcome with outline`) | dock-surface-replace |
| `/icons` | Shell with 4 panel-headers (Files / Inspector / Outline / Console) + 3 action buttons (Refresh / Clear console / New file) backed by migrated `<Icon>` primitives | icons |
| `/context-menu-default` | Outline panel in Shell.Right with default `<Panel.ContextMenu.Default>` items (Collapse all / Expand all / Sort-by submenu) | panel-context-menu |
| `/styles` (shared with `/themes`) | Toolbar with 5-style buttons + 2-theme buttons + 2-mode buttons + a panel + toolbar-item to measure | styles, themes |
| `/tool-catalog` | Registry with Node Map (force + tree configs) + Welcome + brainstorm mode + AddToolMenu mounted | tool-catalog |
| `/context-menu-async` | Outline + Characters + Stories panels with per-tool `contextMenu` descriptors (sync + async resolver) + `story-workspace:tool-action` custom-event wiring | context-menu |
| `/story-persistence` | `useStoryLayout` wired with 3 stories (lab-notebook, gilded-cage, undelivered) + story-switcher + dockview substrate + the actual v1→v2 migrator | corruption-recovery, story-switcher |
| `/empty-panel` | Empty-panel placeholder in dockview group + AddToolMenu chooser flow + registry with `empty-panel` excluded from picks | empty-panel |
| `/workspace-shapes` | Both dockview + traditional substrates behind a `shape-switcher` toolbar + same registry serving both | workspace-shapes |

**Coverage gap if all 3 smokes are deleted:** "Shell renders all six regions + ARIA separators" is no longer directly asserted. Other migrated specs implicitly require regions to exist (panel-context-menu needs Shell.Right, etc.) but nothing asserts "all 6 regions co-present" or "separators count ≥ 4". Two ways to close:
- (a) Add a small `harness-composition.spec.ts` in the harness asserting the harness's own Shell mounts all 6 regions with ≥ 4 separators — ~15 LOC, no migration just authoring.
- (b) Skip — accept that other migrated specs cover the load-bearing regions; absent ones (footer, bottom) get implicit checks via theme/style specs.

**Recommendation: (a)** — cheap to author, closes a real gap.

## LOC bar reminder

`examples/starter-workspace` is **247 LOC** (the harness LOC bar per handoff). Harness mounts ~9 routes; if each is ~30–40 LOC (a tiny Shell wrapper + the route-specific wiring), total is ~300–400 LOC including shared mount/router. If the harness exceeds 500 LOC, complexity has been invented — re-decompose.

## Demo-specific bits NOT to carry over

If the scaffolder is tempted to copy these from demo apps, **DON'T**:

- Demo polish: welcome page graphics, file-tree mocks, fake-data ergonomics in db-explorer.
- "Swap window doesn't do anything" / "Update editor doesn't do anything" / "fail with good intentions" wiring — handoff explicitly flags these as broken demo gestures.
- The three demos' `App.tsx` layouts in full — copy only the library-feature wiring per route, not the whole demo shape.
- Demo `package.json` deps beyond what each route's library surface needs.
