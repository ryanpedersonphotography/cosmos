/**
 * Public types for the headless active-view primitive (Phase 1.3).
 *
 * `useActiveView` tracks "which Panel id currently owns the keyboard /
 * dockview focus" so consumers can gate `useKeybinding` `when` clauses,
 * command-palette items, and context-menu entries on the active view.
 *
 * The provider bridges dockview's `onDidActivePanelChange` event into a
 * stable `activeViewId: string | null`. Non-dockview consumers can opt in
 * via the imperative `setActiveView` setter — see `useActiveView` JSDoc
 * for the full focus-model resolution.
 */

import type * as React from 'react';
// Re-export route per ADR-0003 (dockview-bridge specificity): only
// `src/dock-surface/*` and `src/types/*` may directly import from
// `dockview-react`. Active-view consumes the type through the bridge's
// own re-export, keeping the dockview boundary narrow.
import type { DockviewApi } from '../dock-surface';

/**
 * Value carried by the active-view context.
 *
 * `activeViewId` is a primitive (`string | null`) — identity is automatic.
 * `setActiveView` is stable across renders so consumers can call it from
 * effects / event handlers without retriggering downstream memos.
 */
export interface ActiveViewContextValue {
  /**
   * Id of the panel that currently owns active-view focus, or `null`
   * when no panel is active. Bridged from dockview's
   * `onDidActivePanelChange` when a `DockviewApi` is attached via
   * `<ActiveViewProvider dockviewApi={…}>`; otherwise driven by
   * imperative `setActiveView` calls from explicit registrants.
   */
  activeViewId: string | null;
  /**
   * Imperatively set the active view id. Identity is stable across
   * renders.
   *
   * Used by non-dockview consumers (a Panel outside the dock, a
   * hand-rolled view registering itself on focus, a programmatic test
   * setting up a fixture state). When a `dockviewApi` is also attached
   * to the provider, the dockview event is the authoritative driver —
   * imperative writes ARE accepted but the next dockview-focus change
   * will overwrite them.
   *
   * Pass `null` to clear the active view.
   */
  setActiveView: (id: string | null) => void;
}

/**
 * Result of the `useActiveView()` hook. Returns the same shape as the
 * context value; named distinctly so consumers can refer to it as
 * `UseActiveViewResult` at call sites.
 */
export type UseActiveViewResult = ActiveViewContextValue;

/**
 * Props for `<ActiveViewProvider>`. Mirrors the controlled / uncontrolled
 * triple convention established by `<Shell>`'s `collapsed` /
 * `defaultCollapsed` / `onCollapsedChange` and `useDisclosure`'s
 * `open` / `defaultOpen` / `onOpenChange`.
 */
export interface ActiveViewProviderProps {
  /**
   * Live `DockviewApi` to bridge focus events from. When supplied, the
   * provider subscribes to `api.onDidActivePanelChange` and updates
   * `activeViewId` to the active panel's id on every change. `null` or
   * `undefined` means no dockview is attached and the active view is
   * driven exclusively by imperative `setActiveView` calls.
   *
   * Identity may change across renders — the provider re-subscribes
   * when the api reference changes (re-mounting a `<DockSurface>` is
   * the typical trigger).
   */
  dockviewApi?: DockviewApi | null;
  /**
   * Controlled active view id. When present, internal state is bypassed
   * and `onActiveViewChange` is the only path the consumer learns about
   * focus changes. Dockview-event-driven writes still fire
   * `onActiveViewChange` so consumers can persist the value.
   */
  activeViewId?: string | null;
  /**
   * Uncontrolled initial value. Used only on mount (mirrors `useState`'s
   * initializer behaviour); subsequent renders that change this prop do
   * NOT re-seed the state.
   */
  defaultActiveViewId?: string | null;
  /**
   * Fires whenever the active view id changes — from dockview's event,
   * from an imperative `setActiveView` call, or from a controlled-prop
   * update. The new value is passed as the single argument.
   */
  onActiveViewChange?: (activeViewId: string | null) => void;
  children?: React.ReactNode;
}
