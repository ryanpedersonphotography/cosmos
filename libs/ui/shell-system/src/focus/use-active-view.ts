import * as React from 'react';

import { ActiveViewContext } from './active-view-context';
import type { UseActiveViewResult } from './types';

/**
 * Read the active-view context from inside a `<ActiveViewProvider>`.
 *
 * Returns the current `activeViewId: string | null` and a stable
 * `setActiveView(id)` setter. Consumers compose the id into
 * `useKeybinding({ when: () => useActiveView().activeViewId === '…' })`,
 * command-palette filters, context-menu predicates, etc. — anywhere a
 * "which view owns focus right now?" question gates UI.
 *
 * # Provider gate
 *
 * Throws `Error('useActiveView must be used inside <ActiveViewProvider>')`
 * when called outside a provider, mirroring `useShell` at
 * `src/shell/shell.tsx:46-52`. Wrap the surface that needs active-view
 * tracking — typically the entire app, or a sub-tree containing a
 * `<DockSurface>` — in `<ActiveViewProvider>` to opt in.
 *
 * # Focus-model resolution (spec A18)
 *
 * The roadmap's Phase 1.3 § "Design constraints" leaves the focus-model
 * choice intentionally ambiguous between four approaches:
 *
 *   1. **Pure heuristic** — install a window-level `focusin`/`focusout`
 *      listener and walk the DOM up from `event.target` to find the
 *      nearest ancestor with a `data-panel-id` attribute, set that as
 *      `activeViewId`. Fragile when focus lands in deeply-nested inputs
 *      or shadow-root content; requires every Panel to emit a data-attr
 *      (the spec's probe `panel-data-attribute-precedent` confirms
 *      `<Panel>` does NOT currently emit `data-panel-id`).
 *   2. **Pure explicit opt-in** — consumers wrap each Panel-bearing
 *      tree in `<ActiveViewRegistration panelId="…">`. Robust but
 *      forces every Panel to register; verbose at call sites.
 *   3. **Hybrid** — explicit-registration if any consumer has opted in;
 *      heuristic fallback otherwise. Two code paths, two failure modes.
 *   4. **Bridge to dockview's `onDidActivePanelChange`** — let dockview
 *      decide which panel is active (it already does the right thing
 *      for tab-click, keyboard nav, drag-and-drop, floating-group
 *      activation, programmatic `api.getPanel(id).api.setActive()`),
 *      and surface that decision via context.
 *
 * # Chosen approach: (4) dockview-event bridge + imperative escape hatch
 *
 * Rationale: dockview is the canonical owner of "which panel is
 * active" semantics in this codebase — Panels rendered in
 * `<DockSurface>` are first-class dockview panels and their active
 * state is already tracked. Subscribing to `onDidActivePanelChange`
 * is one well-typed event signature (see
 * `node_modules/dockview-core/dist/cjs/api/component.api.d.ts:385` —
 * `Event<IDockviewPanel | undefined>`) and stays in sync with every
 * way a panel can become active. The heuristic-watcher options all
 * re-derive a fact dockview already exports.
 *
 * Trade-off: the bridge only fires when a `DockviewApi` is attached
 * to `<ActiveViewProvider dockviewApi={…}>`. Consumers running views
 * outside a dockview surface (a standalone `<Panel>` rendered into
 * `<Shell.Center>`, a hand-rolled view, a future split-surface pane)
 * must opt in explicitly by calling the `setActiveView(id)` setter
 * returned from this hook — on mount, on focus, or however the
 * consumer wants to wire it. That's the documented escape hatch: ONE
 * source of truth for the value, TWO paths into the writer.
 *
 * What we explicitly avoid: pure-heuristic watchers (fragile across
 * shadow roots and nested inputs) and forcing every `<Panel>` to ship
 * a `data-panel-id` attribute it doesn't otherwise need. We also
 * avoid modifying `<Panel>` from this phase — per the roadmap's
 * "Files NOT to touch" list, focus tracking does not require
 * `<Panel>` participation.
 *
 * # Identity stability
 *
 * `activeViewId` is a primitive (`string | null`) so identity is
 * automatic. `setActiveView` is `useCallback`-wrapped with an empty
 * dep array — reference identity is stable for the lifetime of the
 * provider. Safe to use as an effect dependency.
 *
 * @example
 *   import {
 *     ActiveViewProvider,
 *     useActiveView,
 *     useKeybinding,
 *     DockSurface,
 *   } from 'shell-system';
 *
 *   function App() {
 *     const [api, setApi] = useState<DockviewApi | null>(null);
 *     return (
 *       <ActiveViewProvider dockviewApi={api}>
 *         <DockSurface tools={…} onReady={setApi} … />
 *         <PaletteOpener />
 *       </ActiveViewProvider>
 *     );
 *   }
 *
 *   function PaletteOpener() {
 *     const { activeViewId } = useActiveView();
 *     useKeybinding({
 *       key: 'Cmd+K',
 *       command: 'editor.gotoFile',
 *       when: () => activeViewId === 'editor.main',
 *     });
 *     return null;
 *   }
 *
 * @public
 */
export function useActiveView(): UseActiveViewResult {
  const ctx = React.useContext(ActiveViewContext);
  if (!ctx) {
    throw new Error('useActiveView must be used inside <ActiveViewProvider>');
  }
  return ctx;
}
