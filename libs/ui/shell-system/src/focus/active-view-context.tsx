import * as React from 'react';

import type { ActiveViewContextValue, ActiveViewProviderProps } from './types';

/**
 * Internal context node. `null` outside a provider — the consumer hook
 * (`useActiveView`) throws a descriptive error in that case, mirroring
 * `useShell` (`src/shell/shell.tsx:46-52`).
 */
export const ActiveViewContext = React.createContext<ActiveViewContextValue | null>(null);

/**
 * `<ActiveViewProvider>` — hosts the active-view state for a sub-tree.
 *
 * Bridges dockview's `onDidActivePanelChange` event into a stable
 * `activeViewId: string | null` when a live `DockviewApi` is passed via
 * the `dockviewApi` prop. Consumers without a dockview surface can drive
 * the value imperatively via the `setActiveView` setter returned from
 * `useActiveView()`.
 *
 * # Controlled / uncontrolled
 *
 * The triple `activeViewId` / `defaultActiveViewId` / `onActiveViewChange`
 * mirrors the project convention (see `src/shell/shell.tsx` collapsed
 * triple and `src/disclosure/use-disclosure.ts`):
 *
 * - `activeViewId` present → controlled mode. Internal state is bypassed
 *   on read; writers (dockview event, imperative `setActiveView`) emit
 *   `onActiveViewChange` only — the parent owns the value.
 * - `activeViewId` absent → uncontrolled mode. Internal state is seeded
 *   from `defaultActiveViewId` ONCE on mount; writers update internal
 *   state AND fire `onActiveViewChange`.
 *
 * # StrictMode safety
 *
 * The dockview-subscription `useEffect` is symmetric with cleanup — the
 * returned disposer's `dispose()` is called in the cleanup. Strict-mode's
 * double-invoke runs the effect twice; the first cleanup disposes the
 * first subscription completely, so the second subscription is fresh.
 * No listener leaks.
 */
export function ActiveViewProvider({
  dockviewApi,
  activeViewId: controlledActiveViewId,
  defaultActiveViewId = null,
  onActiveViewChange,
  children,
}: ActiveViewProviderProps): React.ReactElement {
  const [internalActiveViewId, setInternalActiveViewId] = React.useState<string | null>(
    defaultActiveViewId,
  );

  const isControlled = controlledActiveViewId !== undefined;
  const activeViewId = isControlled ? controlledActiveViewId : internalActiveViewId;

  // Refs so the setter we hand out below stays stable across renders
  // while still reading the latest controlled-flag / callback per write.
  const isControlledRef = React.useRef(isControlled);
  isControlledRef.current = isControlled;
  const onActiveViewChangeRef = React.useRef(onActiveViewChange);
  onActiveViewChangeRef.current = onActiveViewChange;
  // Hold the latest value too so a dockview event firing in quick
  // succession with the same id is deduped (no spurious onChange).
  const activeViewIdRef = React.useRef(activeViewId);
  activeViewIdRef.current = activeViewId;

  const setActiveView = React.useCallback((next: string | null) => {
    // Dedup at the writer — both the dockview-event path and the
    // imperative path go through here. Avoid re-renders / spurious
    // onChange fires when the value didn't actually change.
    if (activeViewIdRef.current === next) return;
    if (!isControlledRef.current) {
      setInternalActiveViewId(next);
    }
    // Optimistically update the ref so a sync follow-up call with the
    // same value also dedupes (controlled mode never updates internal
    // state, so the ref would otherwise lag a render).
    activeViewIdRef.current = next;
    onActiveViewChangeRef.current?.(next);
  }, []);

  // Subscribe to dockview's active-panel event when an api is attached.
  // Resubscribe whenever the api identity changes — re-mounting a
  // <DockSurface> hands the provider a fresh api.
  React.useEffect(() => {
    if (!dockviewApi) return;
    const disposable = dockviewApi.onDidActivePanelChange((panel) => {
      setActiveView(panel?.id ?? null);
    });
    return () => {
      disposable.dispose();
    };
  }, [dockviewApi, setActiveView]);

  const value = React.useMemo<ActiveViewContextValue>(
    () => ({ activeViewId, setActiveView }),
    [activeViewId, setActiveView],
  );

  return <ActiveViewContext.Provider value={value}>{children}</ActiveViewContext.Provider>;
}
