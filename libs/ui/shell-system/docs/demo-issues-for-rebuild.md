# Demo issues for rebuild

**Status:** FULFILLED by `examples/showcase/` at commits `597b33a` (initial bells-and-whistles view) + `89cdb33` (primitive-coverage gap fill). Body retained as historical reference for the deleted demos' patterns and the rebuild constraints they generated. The original 5-phase rebuild roadmap at [`docs/roadmap-showcase.md`](./roadmap-showcase.md) was SUPERSEDED — see that file's status header for the reshape rationale.
**Last updated:** 2026-05-19 (status header), 2026-05-17 (body)
**Authored by:** Phase 1.3 of the e2e-harness-extraction roadmap (`docs/roadmap-e2e-harness.md`), the price of deleting `examples/{ide-demo,story-workspace,db-explorer}`.

This file captures every demo-shape issue, broken gesture, and UX-intent cue the three deleted demo apps left behind, so that a future "rebuild a real consumer reference" effort starts from a known-issues list rather than the same shape that just got deleted. The library surface is consumer-stable — what failed in these demos was the demo wiring, not the primitives. `examples/starter-workspace/` (the minimal canonical reference) and `tests/e2e-app/` (the test harness) survive and exercise the library; the broader "what would a polished consumer look like" question is what a rebuild would answer.

---

## Known-broken gestures (user-flagged)

Captured verbatim / paraphrased from user feedback during the run-up to deletion. These were the load-bearing reasons the demos were earmarked for deletion rather than incremental polish.

### "Swap window does nothing"

The `⇄ Swap Welcome` toolbar button in `examples/ide-demo/src/App.tsx` (around line 329, label rendered in a Toolbar.Item) was wired to a handler that visibly didn't move anything in the dock. Whatever the intended demonstration of `replaceDockPanel` was here, the button as shipped did not produce a perceptible change for the user pressing it. The library's `replaceDockPanel` itself works (the harness's `dock-replace` route + `dock-surface-replace.spec.ts` migrated in Phase 1.2 prove this — and that spec passes). The bug was in the demo's wiring, not in the primitive.

**Rebuild guidance:** if a future consumer reference exposes a "swap a panel for a different tool" gesture, wire it directly via `replaceDockPanel(api, panelId, newSpec)` and verify the panel's `params` actually change in the rendered output before shipping. The harness route is a good reference for the minimum-viable wiring.

### "Update editor does nothing"

The `⇪ Update Editor` toolbar button (also in `examples/ide-demo/src/App.tsx` around line 342) was meant to demonstrate updating a panel's `params` in place (e.g. swap `main.tsx` → `other.tsx` to test `updateParameters`). As shipped, pressing the button produced no observable change. Same pattern as the swap bug: the primitive works (the dock-replace e2e spec covers param-update + different-component-replace paths), the demo wiring didn't.

**Rebuild guidance:** any "update this panel's content/params" affordance needs a visible output that the user can confirm changed (e.g. file name in the panel header, or the editor body text). Treat any silent no-op as a bug, not a missing feature.

### "Fail with good intentions"

User shorthand for: the demos try to demonstrate everything at once, end up wiring half of it incorrectly, and leave buttons that look meaningful but don't do what they appear to. The cumulative effect is worse than no demo — a user trying to understand the library through the demo will assume the library is broken when the demo is broken.

**Rebuild guidance:** prefer many small focused demos (one tool / one gesture / one scenario each) over one big demo trying to be a real IDE. The current `tests/e2e-app/` harness uses this shape — one route per scenario — and is dramatically easier to keep working.

### "Way too much code"

`examples/ide-demo/src/App.tsx` was 467 LOC. `examples/story-workspace/src/App.tsx` was 510 LOC. `examples/db-explorer/src/App.tsx` was 272 LOC. The two larger demos were big enough that a reader trying to extract "what's the minimum to mount a Shell?" couldn't tell what was load-bearing vs. demo polish. `examples/starter-workspace/src/App.tsx` (252 src-LOC, retained as the canonical minimal-consumer reference) is the right size for that job; the deleted demos collectively were not.

**Rebuild guidance:** if a future demo needs to be larger than ~250 LOC, that's a signal to split it into a route-per-scenario shape (like the harness), not one mega-App. Per-route components let a reader see one wiring at a time.

---

## Demo-shape issues

Issues noticed reading the three demos' `src/**` while preparing Phase 1.3 deletion. Not user-reported — these are observations a maintainer staring at the code would make.

### Over-coupled `App.tsx` files

All three demos centralized layout, registry composition, panel specs, custom-event listeners, appearance state, and toolbar wiring into a single `App.tsx`. `examples/ide-demo/src/App.tsx` was the worst offender (467 LOC of mixed concerns: theme axis controls, dock layouts for multiple modes, custom-event bus wiring for `PomodoroBus`, AddToolMenu state, and several no-op buttons in one file). `examples/story-workspace/src/App.tsx` (510 LOC) coupled story-switcher state, layout migrator wiring, workspace-shape switching, AND empty-panel chooser into one component.

**Rebuild guidance:** the harness pattern — one route per concern, each route is a small component — is the right shape. Even for a real consumer reference, prefer composition (a `<DockLayout>` + a `<ToolbarBar>` + a `<ThemeControls>` etc.) over a 500-LOC App.

### Mock-data sprawl

`examples/db-explorer/src/mock-db.ts` (102 LOC of fake schema rows / tables / query results) and `examples/story-workspace/src/stories.ts` (46 LOC of canned story objects) shipped substantial mock data that wasn't load-bearing for demonstrating the library — the data existed so the tools had something to render. A demo's job is to show how to wire the library; faking data fidelity beyond "enough that the panel isn't blank" is wasted effort.

**Rebuild guidance:** if a tool needs data to render meaningfully, prefer a hard-coded one-line placeholder (e.g. `<div>schema preview</div>`) over a multi-screen mock dataset. If a richer dataset matters for the demonstration (e.g. proving a virtualized list works at 10k rows), keep it in a single file and call it out explicitly — don't let mock data leak across multiple tool components.

### Hand-rolled patterns that should use library primitives

A few examples in the deleted demos hand-rolled UI for things the library shipped primitives for. Most visible: `examples/story-workspace/src/tools/empty-panel.tsx` styled its own chooser menu chrome inline instead of using `<AddToolMenu>` directly with `<Panel.ContextMenu>`. This is the kind of drift that happens when a demo is large enough that a contributor adding a new feature doesn't go looking for existing seams first.

**Rebuild guidance:** before adding a new pattern in a demo, grep `src/` for an existing primitive that does the same job — and if there isn't one but the pattern would generalize, that's a candidate for a new library primitive (file as friction-note rather than absorbing into the demo). The `examples/starter-workspace/` discipline of "if it isn't a one-liner using a library primitive, it doesn't belong in starter" is the right floor for any future demo.

### E2E driver buttons left in the toolbar

Both `ide-demo` and `story-workspace` had toolbar buttons whose only purpose was to give Playwright something to click — e.g. the dock-replace buttons in ide-demo (`⇄ Swap Welcome`, `⇪ Update Editor`) were structured for the e2e flow more than for a human user. After Phase 1.2 moved every e2e spec to `tests/e2e-app/`, these buttons no longer have a justification in any future "real consumer demo." A rebuild should NOT port these — they belong in the harness routes (where they already live).

**Rebuild guidance:** the rule is "demos are for humans, harnesses are for Playwright." Any "this button only exists so the test can click it" wiring goes in `tests/e2e-app/src/routes/*.tsx`, never in a consumer-facing demo.

### Composed-registry pattern is correct, demo wiring around it was not

The `composeRegistries` + per-system catalog pattern (e.g. `examples/ide-demo/src/catalog.tsx`'s `demoRegistry`) is the library-blessed way to assemble a tool catalog from multiple sources. The pattern itself works (proved by `tests/e2e-app/e2e/tool-catalog.spec.ts`). What was suspect in the demos was the use of large per-tool config blobs co-located with the catalog file — for `ide-demo` the catalog grew to 192 LOC, mostly per-tool configuration noise. Composition is fine; the per-tool blobs should live next to their tool component.

**Rebuild guidance:** keep `composeRegistries(...)` thin (just registry imports + composition), and keep each per-tool `createToolRegistry` call adjacent to that tool's component file. The catalog index file should be a five-line composition, not a 200-LOC monolith.

---

## UX cues from demo authoring intent

What each demo was *trying* to demonstrate. Useful for a future rebuild that wants to preserve the intent without copying the shape.

### `examples/ide-demo/` — "an IDE-shaped demonstration of every primitive"

The largest of the three demos. Tried to show: every Shell region populated; multiple appearance axes (5 styles × 2 themes × 2 modes) switchable from a toolbar; a working DockSurface with `replaceDockPanel` and `addDockPanel` gestures; a tool catalog composed via `composeRegistries`; an `AddToolMenu` flow; a Pomodoro timer bus to show custom-event communication between tools; and most of the panel-action / context-menu seams.

**Authoring intent:** "if a consumer wanted a vibe check that the library can do everything an IDE shell needs, this is the page they'd visit." Real value: it caught regressions in primitives that the unit tests didn't (which is partly why the e2e specs lived inside it). Failure mode: at 467 LOC it became impossible to refactor without breaking something, and the broken gestures were the proof.

**Preserve in any rebuild:** the goal of "vibe check across every primitive on one page" is legitimate. The means (one big App.tsx) is not. A rebuild could split this into one route per primitive, with a top-level index page listing them — which is essentially what `tests/e2e-app/` already does (just without consumer-facing polish).

### `examples/story-workspace/` — "the four interaction primitives composed end-to-end"

The proving ground for Phases 5a–5d of the interaction-primitives roadmap (`docs/roadmap-interaction-primitives.md`, completed prior to this run). Tried to show: per-tool context menus with the default menu chrome; an `empty-panel` placeholder that opens an `AddToolMenu` chooser via right-click; per-story versioned layout persistence (`useVersionedStorage`) with a story-switcher; v1→v2 migration scenarios; corruption-recovery fallback; AND a mixed-substrate demonstration (dockview + traditional CSS-grid behind a shape-switcher).

**Authoring intent:** "prove the interaction primitives compose for a non-trivial domain (stories / chapters / scenes themed)." Real value: it shook out subtle bugs in `useVersionedStorage` and `<Panel.ContextMenu>` during the interaction-primitives roadmap. Failure mode: trying to show all four primitives + mixed substrates on one app meant the App.tsx hit 510 LOC and the workspace-shape switcher logic interleaved with the story-switcher logic in confusing ways.

**Preserve in any rebuild:** the v1→v2 migrator pattern is real and useful — it's now ported into `tests/e2e-app/src/routes/story-persistence.tsx` for the harness. The mixed-substrate demonstration (one registry serving dockview + traditional) is also a real architectural premise worth showing; the harness's `workspace-shapes.tsx` route is the minimum-viable version. A consumer-facing rebuild could surface both with cleaner per-scenario isolation.

### `examples/db-explorer/` — "the library is shape-agnostic, not IDE-locked"

The smallest of the three demos. Tried to show: the same primitives that build an IDE shell also build a database explorer (left-pane schema tree → right-pane query editor + results), with a "schema mode" that swapped panels at runtime. Custom-event bus (`QueryResultBus`) connected the query editor to the results grid.

**Authoring intent:** "rebuts the assumption that this library is just for code editors." Real value: surfaced that the primitives genuinely don't care about domain — same Shell, same DockSurface, different tools. Failure mode: it had one e2e spec (`smoke.spec.ts`) and was in the audit's DELETE bucket because it didn't pull its weight test-wise; the demo existed mostly as marketing for "this can be anything." Useful for that purpose; not useful for catching regressions.

**Preserve in any rebuild:** the shape-agnosticism claim is worth demonstrating in some form, but it doesn't need an entire workspace app — a single "here's the same primitives rendering a different domain" route in a future consumer-reference workspace would suffice.

---

## What survives

- `examples/starter-workspace/` — canonical minimal-consumer reference. 252 src-LOC. Untouched by this phase.
- `tests/e2e-app/` — test harness (Phase 1.1 + 1.2). All 12 e2e specs migrated from the deleted demos pass against it, plus the new `harness-composition.spec.ts` gap-closure.

## What is intentionally NOT in scope here

- Authoring a replacement consumer reference. This file is a punch-list for *when* that work happens, not a commitment to do it now. The user signaled "rebuild when ready" — this captures what to avoid when that day comes.
- Library primitive changes. The library is consumer-stable; everything broken about the deleted demos was demo-side wiring.
