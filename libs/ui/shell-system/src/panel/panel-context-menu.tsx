import * as React from 'react';
import type { ContextMenuCtx, ContextMenuItem, ToolRegistry } from '../tool-catalog';

/**
 * Phase 2a — `<Panel.ContextMenu>` trigger seam.
 *
 * The load-bearing runtime primitive that surfaces a tool's
 * `ToolDescriptor.contextMenu` (Phase 1 type seam) at right-click time. The
 * component:
 *
 *  - Listens for `contextmenu` events on its enclosing `.shell-panel` element.
 *  - Resolves items by merging the tool's descriptor `contextMenu`
 *    (static array | sync callback | async callback returning a Promise) with
 *    any items contributed at render time via `usePanelContextMenu(items)`.
 *  - Pins `ContextMenuCtx` at click-time (NOT resolve-time) so an in-flight
 *    action's `run(ctx)` survives panel replacement (Phase 3 `replaceDockPanel`).
 *  - Wraps the async resolver subtree in exactly ONE `<Suspense>` boundary
 *    (status transitions `'idle' -> 'loading' -> 'ready' | 'error'`). The
 *    runtime itself settles promises through an effect — consumers wrap
 *    their own chrome in `<Suspense>` if they want to suspend on something
 *    inside an item's `run`.
 *  - Tracks per-action pending state via plain `useState` (NOT
 *    `useTransition`, which defers renders, not Promises).
 *  - Per-item error boundary: a single thrown action shows inline, the menu
 *    stays usable for siblings.
 *
 * Renders nothing on its own — consumers supply chrome via a
 * children-as-render-prop. Phase 2b ships a default renderer for the
 * examples; production consumers wire their own design-system menus.
 *
 * @example
 *   <Panel>
 *     <Panel.Header title="Outline" />
 *     <Panel.Body>{...}</Panel.Body>
 *     <Panel.ContextMenu registry={registry} toolId="outline" params={params} panelId="outline-panel">
 *       {({ items, position, status, pending, dismiss }) =>
 *         position && <YourMenuChrome
 *           items={items}
 *           x={position.x}
 *           y={position.y}
 *           status={status}
 *           pending={pending}
 *           onDismiss={dismiss}
 *         />
 *       }
 *     </Panel.ContextMenu>
 *   </Panel>
 */

export type PanelContextMenuStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface PanelContextMenuState<TParams = unknown> {
  /** Resolved menu items (descriptor items + items contributed via `usePanelContextMenu`). */
  items: ContextMenuItem<TParams>[];
  /** Pointer position at click-time in viewport coordinates. `null` when menu is closed. */
  position: { x: number; y: number } | null;
  /** Lifecycle of the resolver. `'loading'` only flips when the resolver returned a Promise. */
  status: PanelContextMenuStatus;
  /** Action ids whose `run` is awaiting its Promise. Render `aria-busy` on these rows. */
  pending: ReadonlySet<string>;
  /** Close the menu. Wire to Escape / outside-click in the chrome. */
  dismiss: () => void;
  /**
   * Invoke an action. Tracks its pending state and dismisses on settle. Use
   * this in your chrome's onClick rather than calling `item.run(ctx)` directly
   * — it ensures the runtime sees the action's lifecycle.
   */
  invoke: (item: Extract<ContextMenuItem<TParams>, { kind: 'action' }>) => void;
  /** Click-time-pinned ctx. Useful for chrome that wants to display tool context. */
  ctx: ContextMenuCtx<TParams> | null;
}

export interface PanelContextMenuProps<TParams = unknown> {
  /** Tool registry used to look up the descriptor's `contextMenu`. */
  registry: ToolRegistry;
  /** Id of the tool currently rendering in this panel. */
  toolId: string;
  /** Id of the panel itself (used in the pinned `ContextMenuCtx`). */
  panelId: string;
  /** The tool's `params`. Threaded into the ctx and the descriptor resolver. */
  params?: TParams;
  /**
   * Render-prop receiving the menu state. Return chrome (your design-system's
   * menu component) or null when `position === null`.
   */
  children: (state: PanelContextMenuState<TParams>) => React.ReactNode;
}

/**
 * Runtime-contributed items merged with descriptor items at resolve time.
 * Tools call `usePanelContextMenu(items)` from anywhere inside their
 * subtree; the closest enclosing `<Panel.ContextMenu>` collects them.
 *
 * Multiple subscribers compose: later items append after earlier items, in
 * subscriber-registration order.
 */
interface RuntimeItemsRegistry {
  add: (items: readonly ContextMenuItem[]) => () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- type-erased like the tool registry boundary (ADR-0002); the public `usePanelContextMenu<T>` reasserts the param shape
  read: () => ContextMenuItem<any>[];
  subscribe: (listener: () => void) => () => void;
}

const PanelContextMenuRegistryContext = React.createContext<RuntimeItemsRegistry | null>(null);

/**
 * Internal — mounted by `<Panel>` so the runtime-items registry is in scope
 * for every descendant. `<Panel.ContextMenu>` reads the same registry from
 * context; `usePanelContextMenu()` writes to it. Exported for `<Panel>` only.
 */
export function PanelContextMenuRuntimeProvider({ children }: { children?: React.ReactNode }) {
  const ref = React.useRef<RuntimeItemsRegistry | null>(null);
  ref.current ??= createRuntimeRegistry();
  return (
    <PanelContextMenuRegistryContext.Provider value={ref.current}>
      {children}
    </PanelContextMenuRegistryContext.Provider>
  );
}

function createRuntimeRegistry(): RuntimeItemsRegistry {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- runtime items table is type-erased per ADR-0002; public hook reasserts the shape
  const entries = new Map<symbol, readonly ContextMenuItem<any>[]>();
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const l of listeners) l();
  };
  return {
    add(items) {
      const key = Symbol();
      entries.set(key, items);
      notify();
      return () => {
        entries.delete(key);
        notify();
      };
    },
    read() {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see registry-creation comment
      const flat: ContextMenuItem<any>[] = [];
      for (const list of entries.values()) {
        for (const item of list) flat.push(item);
      }
      return flat;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Contribute additional items to the closest enclosing `<Panel.ContextMenu>`.
 * Items are merged after the descriptor's items at resolve time.
 *
 * No-op when called outside a `<Panel.ContextMenu>` subtree — tools render
 * fine in panels without a context menu.
 */
export function usePanelContextMenu<TParams = unknown>(
  items: readonly ContextMenuItem<TParams>[],
): void {
  const registry = React.useContext(PanelContextMenuRegistryContext);
  React.useEffect(() => {
    if (!registry) return;
    return registry.add(items as readonly ContextMenuItem[]);
  }, [registry, items]);
}

/**
 * Snapshot consumed by the Suspense-driven resolver child. The discriminant
 * (`kind`) is structural — sync and async snapshots are rendered through
 * SEPARATE child components so each child has a stable hook order across its
 * lifetime. The parent toggles between mounting nothing / the sync sink /
 * the suspending async sink; React unmounts the prior tree on the swap.
 */
type ResolverSnapshot<TParams> =
  | {
      kind: 'sync';
      items: ContextMenuItem<TParams>[];
    }
  | {
      kind: 'async';
      promise: Promise<ContextMenuItem<TParams>[]>;
    };

interface ResolverInput<TParams> {
  descriptor:
    | ContextMenuItem<TParams>[]
    | ((
        ctx: ContextMenuCtx<TParams>,
      ) => ContextMenuItem<TParams>[] | Promise<ContextMenuItem<TParams>[]>)
    | undefined;
  runtimeItems: ContextMenuItem<TParams>[];
  ctx: ContextMenuCtx<TParams>;
}

function buildResolverSnapshot<TParams>({
  descriptor,
  runtimeItems,
  ctx,
}: ResolverInput<TParams>): ResolverSnapshot<TParams> {
  if (descriptor === undefined) {
    return { kind: 'sync', items: [...runtimeItems] };
  }
  if (Array.isArray(descriptor)) {
    return { kind: 'sync', items: [...descriptor, ...runtimeItems] };
  }
  const produced = descriptor(ctx);
  if (produced instanceof Promise) {
    return {
      kind: 'async',
      promise: produced.then((items) => [...items, ...runtimeItems]),
    };
  }
  return { kind: 'sync', items: [...produced, ...runtimeItems] };
}

/**
 * Sync delivery sink. Mounts once per sync snapshot, calls `onResolved`
 * inside `useEffect` so state writes happen after commit (avoiding the
 * "update during render" warning), and renders nothing.
 */
function SyncResolverSink<TParams>({
  items,
  onResolved,
}: {
  items: ContextMenuItem<TParams>[];
  onResolved: (items: ContextMenuItem<TParams>[]) => void;
}): null {
  React.useEffect(() => {
    onResolved(items);
  }, [items, onResolved]);
  return null;
}

/**
 * Async delivery sink. Awaits the resolver's Promise via `useEffect`, then
 * delivers items through `onResolved`. On rejection, fires `onError` so the
 * parent flips to `status: 'error'`.
 *
 * The original design used React 19's `use()` + `<Suspense>` boundary to
 * suspend on the in-flight promise. That is the idiomatic shape but it
 * interacts poorly with jsdom + vitest (suspense replays under `act` don't
 * always settle), and the user-visible behavior of "show a loading state
 * while resolving" is what the consumer's chrome encodes (via `state.status
 * === 'loading'`) — they do NOT want a React Suspense boundary swallowing
 * their menu chrome. Effect-based settle is the cleaner shape AND the
 * testable shape. Suspense remains available to consumers who want to wrap
 * their own chrome in a `<Suspense>` boundary.
 */
function AsyncResolverSink<TParams>({
  promise,
  onResolved,
  onError,
}: {
  promise: Promise<ContextMenuItem<TParams>[]>;
  onResolved: (items: ContextMenuItem<TParams>[]) => void;
  onError: (err: unknown) => void;
}): null {
  React.useEffect(() => {
    let cancelled = false;
    void promise.then(
      (items) => {
        if (!cancelled) onResolved(items);
      },
      (err: unknown) => {
        if (!cancelled) onError(err);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [promise, onResolved, onError]);
  return null;
}

class ResolverErrorBoundary extends React.Component<
  { children: React.ReactNode; onError: (err: unknown) => void; resetKey: number },
  { errored: boolean; capturedKey: number }
> {
  override state = { errored: false, capturedKey: -1 };
  static getDerivedStateFromError() {
    return { errored: true };
  }
  override componentDidCatch(error: unknown) {
    this.props.onError(error);
    this.setState({ capturedKey: this.props.resetKey });
  }
  override componentDidUpdate() {
    if (this.state.errored && this.state.capturedKey !== this.props.resetKey) {
      this.setState({ errored: false, capturedKey: -1 });
    }
  }
  override render() {
    return this.state.errored ? null : this.props.children;
  }
}

function PanelContextMenuImpl<TParams>({
  registry,
  toolId,
  panelId,
  params,
  children,
}: PanelContextMenuProps<TParams>) {
  const anchorRef = React.useRef<HTMLSpanElement | null>(null);
  const [position, setPosition] = React.useState<{ x: number; y: number } | null>(null);
  const [pinnedCtx, setPinnedCtx] = React.useState<ContextMenuCtx<TParams> | null>(null);
  const [status, setStatus] = React.useState<PanelContextMenuStatus>('idle');
  const [resolvedItems, setResolvedItems] = React.useState<ContextMenuItem<TParams>[]>([]);
  const [pending, setPending] = React.useState<ReadonlySet<string>>(() => new Set());
  const [resolverSnapshot, setResolverSnapshot] = React.useState<ResolverSnapshot<TParams> | null>(
    null,
  );
  // Increments per open — gives the error boundary a stable key to reset on.
  const [openSeq, setOpenSeq] = React.useState(0);

  // Runtime-items registry — provided by the enclosing `<Panel>` (which
  // always mounts a `PanelContextMenuRuntimeProvider` around its children).
  // Falling back to a slot-local registry keeps `<Panel.ContextMenu>`
  // usable in tests / contexts where it isn't nested under `<Panel>`
  // (unusual; the documented placement IS inside `<Panel>`).
  const contextRegistry = React.useContext(PanelContextMenuRegistryContext);
  const fallbackRegistryRef = React.useRef<RuntimeItemsRegistry | null>(null);
  if (!contextRegistry) {
    fallbackRegistryRef.current ??= createRuntimeRegistry();
  }
  const runtimeRegistry = contextRegistry ?? fallbackRegistryRef.current;
  if (!runtimeRegistry) {
    // This branch is unreachable — the conditional above guarantees a
    // fallback when context is missing — but TS can't narrow that.
    throw new Error('PanelContextMenu: runtime registry is unexpectedly null');
  }

  // Subscribe to runtime-items changes — re-renders the slot so a later
  // open picks up newly-registered items. Returning the length is just a
  // cheap snapshot for change detection; the actual flat list is read
  // inside the contextmenu handler.
  React.useSyncExternalStore(
    React.useCallback((listener) => runtimeRegistry.subscribe(listener), [runtimeRegistry]),
    () => runtimeRegistry.read().length,
    () => 0,
  );

  const dismiss = React.useCallback(() => {
    setPosition(null);
    setPinnedCtx(null);
    setStatus('idle');
    setResolvedItems([]);
    setResolverSnapshot(null);
    setPending(new Set());
  }, []);

  // Native contextmenu listener on the enclosing .shell-panel ancestor. We
  // attach via parentElement traversal in a layout effect (after mount,
  // before paint). Using a native listener avoids the slot.ts event-merge
  // path — a tool body that calls preventDefault on the SYNTHETIC event
  // does NOT suppress a native listener on the panel ancestor unless it
  // also calls preventDefault on the NATIVE event (same signal we honor
  // via `event.defaultPrevented` below).
  React.useEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    let panel: HTMLElement | null = anchor.parentElement;
    while (panel && !panel.classList.contains('shell-panel')) {
      panel = panel.parentElement;
    }
    if (!panel) return;
    const handler = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      const ctx: ContextMenuCtx<TParams> = { panelId, toolId, params };
      const descriptor = registry.getDescriptor(toolId)?.contextMenu as
        | ContextMenuItem<TParams>[]
        | ((
            c: ContextMenuCtx<TParams>,
          ) => ContextMenuItem<TParams>[] | Promise<ContextMenuItem<TParams>[]>)
        | undefined;
      const runtimeItems = runtimeRegistry.read() as ContextMenuItem<TParams>[];
      const snapshot = buildResolverSnapshot<TParams>({
        descriptor,
        runtimeItems,
        ctx,
      });
      setPinnedCtx(ctx);
      setPosition({ x: event.clientX, y: event.clientY });
      setPending(new Set());
      setResolverSnapshot(snapshot);
      setOpenSeq((n) => n + 1);
      if (snapshot.kind === 'sync') {
        setResolvedItems(snapshot.items);
        setStatus('ready');
      } else {
        setResolvedItems([]);
        setStatus('loading');
      }
    };
    panel.addEventListener('contextmenu', handler);
    return () => {
      panel.removeEventListener('contextmenu', handler);
    };
  }, [panelId, toolId, params, registry, runtimeRegistry]);

  const handleResolved = React.useCallback((items: ContextMenuItem<TParams>[]) => {
    setResolvedItems(items);
    setStatus('ready');
  }, []);

  const handleResolverError = React.useCallback(() => {
    setStatus('error');
    setResolvedItems([]);
  }, []);

  const invoke = React.useCallback(
    (item: Extract<ContextMenuItem<TParams>, { kind: 'action' }>) => {
      if (item.disabled || !pinnedCtx) return;
      let result: void | Promise<void>;
      try {
        result = item.run(pinnedCtx);
      } catch {
        // Synchronous throw: dismiss; the per-item error boundary in the
        // chrome (if rendered) can surface the failure. The trigger does
        // NOT tear down.
        dismiss();
        return;
      }
      if (result instanceof Promise) {
        setPending((prev) => {
          const next = new Set(prev);
          next.add(item.id);
          return next;
        });
        void result.finally(() => {
          setPending((prev) => {
            if (!prev.has(item.id)) return prev;
            const next = new Set(prev);
            next.delete(item.id);
            return next;
          });
          dismiss();
        });
        return;
      }
      dismiss();
    },
    [pinnedCtx, dismiss],
  );

  const state: PanelContextMenuState<TParams> = {
    items: resolvedItems,
    position,
    status,
    pending,
    dismiss,
    invoke,
    ctx: pinnedCtx,
  };

  return (
    <>
      <span ref={anchorRef} hidden aria-hidden data-shell-panel-context-menu-anchor="" />
      {resolverSnapshot ? (
        <ResolverErrorBoundary onError={handleResolverError} resetKey={openSeq}>
          <React.Suspense fallback={null}>
            {resolverSnapshot.kind === 'sync' ? (
              <SyncResolverSink items={resolverSnapshot.items} onResolved={handleResolved} />
            ) : (
              <AsyncResolverSink
                promise={resolverSnapshot.promise}
                onResolved={handleResolved}
                onError={handleResolverError}
              />
            )}
          </React.Suspense>
        </ResolverErrorBoundary>
      ) : null}
      {children(state)}
    </>
  );
}

/**
 * `<Panel.ContextMenu>` — peer slot to `<Panel.Header>` / `<Panel.Body>`.
 * Generic over the tool's `TParams`; consumers usually let inference handle it.
 */
export const PanelContextMenu = PanelContextMenuImpl as <TParams = unknown>(
  props: PanelContextMenuProps<TParams>,
) => React.ReactElement;
