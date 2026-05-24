import * as React from 'react';
import {
  DockviewReact,
  type DockviewApi,
  type DockviewReadyEvent,
  type DockviewTheme,
  type IDockviewPanelProps,
} from 'dockview-react';
import { cx } from '../internal/cx';
import type { SerializedDockLayout } from '../types/layout';

/**
 * Substrate-agnostic tool component shape — usable in `<DockSurface>` or
 * anywhere a `<ToolHost>` lives.
 *
 * Tools receive ONLY a `params` prop — they never see the Dockview API. The
 * DockSurface internally adapts each registered tool into a Dockview-compatible
 * component.
 *
 * `params` is optional because `DockPanelSpec.params` is also optional and
 * the registry is intentionally type-erased to `DockTool<any>`. Tools MUST
 * handle a missing `params` — either default to `{}` or use optional
 * chaining. Unknown toolIds in `initialLayout` are caught by a dev-mode
 * runtime warn in `DockSurface`, not the type system.
 */
export type DockTool<TParams = void> = React.FunctionComponent<{ params?: TParams }>;

export type DockPanelDirection = 'left' | 'right' | 'above' | 'below' | 'within';

export interface DockPanelSpec<TParams = unknown> {
  /** Unique panel id within this DockSurface instance. */
  id: string;
  /** Key into the `tools` registry that names which component renders. */
  toolId: string;
  /** Visible tab title. Defaults to `id`. */
  title?: string;
  /** Initial parameters passed to the tool's `params` prop. */
  params?: TParams;
  /** Optional positioning relative to a previously-added panel. */
  position?: {
    /** Id of a panel already added to the surface. */
    referencePanel: string;
    /** Direction relative to the reference panel. Default: `'within'` (same tab group). */
    direction?: DockPanelDirection;
  };
}

export interface DockSurfaceProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * Registry of tool components keyed by id. Each tool receives a
   * `params` prop matching `DockTool<TParams>`. Tools are wrapped in an
   * internal adapter so they stay Dockview-agnostic.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- registry holds tools with heterogeneous params shapes; type-erasure is the design (see JSDoc on DockTool above)
  tools: Record<string, DockTool<any>>;
  /**
   * Declarative initial layout — added once when the Dockview API is ready.
   * IGNORED when `layout` is also provided (controlled-mode wins). For more
   * advanced layouts (floating groups, popout windows), use the `onReady`
   * escape hatch.
   */
  initialLayout?: DockPanelSpec[];
  /**
   * Controlled, fully-serialized layout (dockview-core's JSON shape). When
   * provided:
   *   - `initialLayout` is ignored
   *   - the layout is applied via `api.fromJSON(layout)` on ready and on
   *     every change to this prop (dedupe is structural — `JSON.stringify`-
   *     based — so consumers echoing fresh objects back via `onLayoutChange`
   *     do not produce an infinite re-apply loop)
   *   - layout deltas (drag, tab reorder, group split) are reported via
   *     `onLayoutChange(api.toJSON())`
   * Consumer responsibility: ensure persisted layouts reference valid
   * `toolId`s registered in `tools`. The dev-mode unknown-toolId warn only
   * runs in the `initialLayout` path.
   */
  layout?: SerializedDockLayout;
  /**
   * Fires on every structural layout change (drag, tab reorder, group split,
   * floating group move, panel close, panel add). Suppressed when the
   * resulting snapshot would be byte-equal to the previously applied or
   * emitted snapshot.
   */
  onLayoutChange?: (layout: SerializedDockLayout) => void;
  /** Imperative escape hatch — receives the live `DockviewApi`. */
  onReady?: (api: DockviewApi) => void;
  /**
   * Optional `DockviewTheme` object passed straight through to the underlying
   * `<DockviewReact>` (e.g. `themeAbyssSpaced` or a custom theme). NOTE: the
   * shell's `--dv-*` → `--shell-*` token bridge will overpaint this theme's
   * colors unless you also pass `dockviewTokenBridge={false}`. Non-color/
   * behavioral fields on `DockviewTheme` (`gap`, `tabAnimation`,
   * `dndOverlayMounting`, `tabGroupIndicator`, etc.) take effect with the
   * bridge either on or off.
   */
  dockviewTheme?: DockviewTheme;
  /**
   * When `true` (default), the wrapper applies the `shell-dockview-theme`
   * class so DockView inherits the shell's palette/spacing/sizing/motion
   * tokens. Set `false` when you want a `dockviewTheme` object's CSS
   * variables/colors to actually paint — the bridge's
   * `[class*='dockview-theme-']` descendant selector in
   * `src/tokens/dockview-theme.css` would otherwise overpaint them.
   */
  dockviewTokenBridge?: boolean;
}

export interface AddDockPanelOptions {
  /**
   * Optional registry used to reject unknown `toolId`s before hitting
   * dockview. Pass the same record used by `<DockSurface tools={...}>`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- registry holds tools with heterogeneous params shapes; type-erasure is the design (see JSDoc on DockTool above)
  tools?: Record<string, DockTool<any>>;
  /** Internal/shared warn de-dupe set for batch adds. */
  warnedToolIds?: Set<string>;
}

/**
 * Add a `DockPanelSpec` to a live `DockviewApi`.
 *
 * This is the imperative counterpart to `initialLayout`: consumers that need
 * to add panels after mount can use this helper instead of remounting
 * `<DockSurface>`.
 */
export function addDockPanel(
  api: DockviewApi,
  spec: DockPanelSpec,
  options: AddDockPanelOptions = {},
): boolean {
  if (options.tools && !(spec.toolId in options.tools)) {
    if (process.env.NODE_ENV !== 'production' && !options.warnedToolIds?.has(spec.toolId)) {
      options.warnedToolIds?.add(spec.toolId);
      console.warn(
        `[shell-system] DockSurface: panel '${spec.id}' references unknown toolId '${spec.toolId}'. ` +
          `Registered tools: ${Object.keys(options.tools).join(', ') || '(none)'}`,
      );
    }
    return false;
  }

  api.addPanel(toDockviewPanelOptions(spec));
  return true;
}

/**
 * Spec for the replacement panel passed to {@link replaceDockPanel}. The
 * panel's id is taken from the helper's `id` argument — the spec describes
 * the new content (toolId, params, title) that lands in that slot. `position`
 * is intentionally NOT part of this shape: position preservation is the
 * load-bearing invariant of the helper and is derived from the existing
 * panel's group/index, not the caller.
 */
export interface ReplaceDockPanelSpec<TParams = unknown> {
  /** Key into the `tools` registry — may match the existing toolId or differ. */
  toolId: string;
  /** New visible tab title. Defaults to the existing panel's id. */
  title?: string;
  /** New parameters passed to the tool's `params` prop. */
  params?: TParams;
}

export interface ReplaceDockPanelOptions {
  /**
   * Optional registry used to reject unknown `toolId`s before hitting
   * dockview. Pass the same record used by `<DockSurface tools={...}>`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- registry holds tools with heterogeneous params shapes; type-erasure is the design (see JSDoc on DockTool above)
  tools?: Record<string, DockTool<any>>;
}

/**
 * Mutate one DockSurface panel in place — change its `toolId`, `params`,
 * and/or `title` — without losing tab position. Mirrors {@link addDockPanel}
 * as the imperative counterpart for editing-an-existing-panel scenarios
 * (e.g., a right-click "configure" menu that swaps an empty placeholder for
 * a real tool).
 *
 * Two branches by intent:
 * 1. **Same `toolId`, params/title only** — calls `panel.api.updateParameters`
 *    (and `setTitle` if the title differs). The tool component does NOT
 *    remount; scroll, focus, and internal state survive. This is the cheap
 *    path and is what most real-world "edit panel settings" flows want.
 * 2. **`toolId` changes** — removes the existing panel and re-adds the new
 *    spec with `referenceGroup` + `index` derived from the original panel's
 *    group, preserving tab order. Active state is restored if the original
 *    panel was active. The tool component WILL remount (different component);
 *    internal state loss is expected and inherent.
 *
 * Returns `true` on success, `false` when the panel doesn't exist or the new
 * `toolId` is not in the supplied registry (a single dev-mode warn fires for
 * the unknown-toolId case, matching {@link addDockPanel}'s behaviour).
 *
 * @example
 *   // Same-component swap — preserves internal state
 *   replaceDockPanel(api, 'editor-main', {
 *     toolId: 'editor',
 *     params: { filename: 'other.tsx' },
 *   }, { tools: registry.tools });
 *
 *   // Different-component swap — preserves tab position, loses internal state
 *   replaceDockPanel(api, 'slot-1', {
 *     toolId: 'outline',
 *     title: 'Outline',
 *   }, { tools: registry.tools });
 */
export function replaceDockPanel(
  api: DockviewApi,
  id: string,
  newSpec: ReplaceDockPanelSpec,
  options: ReplaceDockPanelOptions = {},
): boolean {
  if (options.tools && !(newSpec.toolId in options.tools)) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[shell-system] DockSurface.replaceDockPanel: panel '${id}' new toolId ` +
          `'${newSpec.toolId}' is not registered. ` +
          `Registered tools: ${Object.keys(options.tools).join(', ') || '(none)'}`,
      );
    }
    return false;
  }

  const panel = api.getPanel(id);
  if (!panel) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[shell-system] DockSurface.replaceDockPanel: no panel found with id '${id}'.`);
    }
    return false;
  }

  // Branch 1 — same component: cheap update via panel.api.updateParameters.
  // panel.api.component is the dockview "component" id, which we set to the
  // shell-system toolId in toDockviewPanelOptions(). Compare against the new
  // toolId to decide whether the underlying React component would change.
  if (panel.api.component === newSpec.toolId) {
    panel.api.updateParameters(newSpec.params ?? {});
    if (newSpec.title !== undefined && newSpec.title !== panel.api.title) {
      panel.api.setTitle(newSpec.title);
    }
    return true;
  }

  // Branch 2 — different component: position-preservation strategy depends
  // on whether the existing panel is alone in its group.
  //
  // When >1 panel in the group, removePanel leaves the group intact and we
  // can re-add at the same group + index — cheap and structurally local.
  //
  // When the panel is the SOLE occupant, removePanel would dispose the
  // group itself, stranding any `referenceGroup` reference we captured. In
  // that case we splice the dockview JSON snapshot — replacing the matching
  // entry in the `panels` record while keeping the surrounding grid shape
  // (group positions, sibling groups, sizes) intact — and re-apply via
  // fromJSON. This is the "full layout round-trip" path the roadmap calls
  // out as the fallback for differing components.
  const group = panel.api.group;
  const wasActive = panel.api.isActive;
  const groupHasSiblings = group.panels.length > 1;

  if (groupHasSiblings) {
    const index = group.panels.indexOf(panel);
    api.removePanel(panel);
    const nextOptions: Parameters<DockviewApi['addPanel']>[0] = {
      id,
      component: newSpec.toolId,
      title: newSpec.title ?? id,
      ...(newSpec.params !== undefined ? { params: newSpec.params as never } : {}),
      position: {
        referenceGroup: group,
        ...(index >= 0 ? { index } : {}),
      },
      inactive: !wasActive,
    };
    api.addPanel(nextOptions);
    return true;
  }

  // Sole-occupant path: splice the serialized snapshot.
  const snap = api.toJSON();
  const nextSnap = {
    ...snap,
    panels: {
      ...snap.panels,
      [id]: {
        ...snap.panels[id],
        id,
        contentComponent: newSpec.toolId,
        ...(newSpec.title !== undefined ? { title: newSpec.title } : { title: id }),
        ...(newSpec.params !== undefined
          ? { params: newSpec.params as Record<string, unknown> }
          : { params: {} }),
      },
    },
  };
  try {
    api.fromJSON(nextSnap);
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[shell-system] DockSurface.replaceDockPanel: fromJSON failed, clearing layout.', err);
    }
    api.clear();
    return false;
  }
  if (wasActive) {
    api.getPanel(id)?.api.setActive();
  }
  return true;
}

/**
 * DockSurface — a tabbed/dockable area, wrapping `dockview-react`. Drag-and-
 * drop tab reorganization, floating groups, and tab groups are handled by
 * the underlying library.
 *
 * Consumers register tools as a `Record<id, Component>` and declare the
 * initial layout via `DockPanelSpec[]`. Each tool receives a simple
 * `{ params }` prop — it stays Dockview-agnostic and can be reused inside
 * `<Panel>`, `<SplitSurface.Pane>`, or rendered standalone.
 *
 * CSS requirement: consumers must also import `dockview-react/dist/styles/dockview.css`
 * (the base structural CSS) in addition to `shell-system/dockview-theme.css`
 * (which themes the dockview to match the shell tokens).
 *
 * @example
 *   const tools = {
 *     'file-tree': ({ params }: { params: { rootPath: string } }) =>
 *       <FileTree path={params.rootPath} />,
 *     inspector: ({ params }: { params: { selectionId: string } }) =>
 *       <Inspector id={params.selectionId} />,
 *   };
 *   <DockSurface
 *     tools={tools}
 *     initialLayout={[
 *       { id: 'tree', toolId: 'file-tree', title: 'Files', params: { rootPath: '/' } },
 *       { id: 'insp', toolId: 'inspector', title: 'Inspector',
 *         params: { selectionId: 'root' },
 *         position: { referencePanel: 'tree', direction: 'right' } },
 *     ]}
 *   />
 */
export function DockSurface({
  tools,
  initialLayout,
  layout,
  onLayoutChange,
  onReady,
  dockviewTheme,
  dockviewTokenBridge = true,
  className,
  ...rest
}: DockSurfaceProps) {
  const components = React.useMemo(() => {
    const map: Record<string, React.FunctionComponent<IDockviewPanelProps>> = {};
    for (const [tid, Tool] of Object.entries(tools)) {
      map[tid] = createToolAdapter(Tool);
    }
    return map;
  }, [tools]);

  const [api, setApi] = React.useState<DockviewApi | null>(null);

  // All values captured by handleReady + the layout-change subscription live
  // in refs so identity churn (e.g., a consumer recreating `tools` /
  // `initialLayout` on every render) does NOT remount Dockview or refire the
  // ready callback. handleReady stays identity-stable across renders.
  const toolsRef = React.useRef(tools);
  toolsRef.current = tools;
  const initialLayoutRef = React.useRef(initialLayout);
  initialLayoutRef.current = initialLayout;
  const layoutRef = React.useRef(layout);
  layoutRef.current = layout;
  const onReadyRef = React.useRef(onReady);
  onReadyRef.current = onReady;
  const onLayoutChangeRef = React.useRef(onLayoutChange);
  onLayoutChangeRef.current = onLayoutChange;

  // Structural dedup: stores the JSON.stringify of the last snapshot we
  // either applied (via fromJSON) or emitted (via onLayoutChange). Used to
  // break the consumer's `onLayoutChange={(l) => setLayout(l)}` echo loop
  // even when `l` is a fresh object reference every time.
  const lastSyncedJsonRef = React.useRef<string | undefined>(undefined);

  const handleReady = React.useCallback((event: DockviewReadyEvent) => {
    const { api: nextApi } = event;
    const currentLayout = layoutRef.current;
    const currentTools = toolsRef.current;
    if (currentLayout !== undefined) {
      try {
        lastSyncedJsonRef.current = JSON.stringify(currentLayout);
        nextApi.fromJSON(currentLayout);
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[shell-system] DockSurface: controlled layout fromJSON failed, falling back to empty layout.', err);
        }
        lastSyncedJsonRef.current = undefined;
        nextApi.clear();
      }
    } else if (initialLayoutRef.current) {
      const warnedToolIds = new Set<string>();
      for (const spec of initialLayoutRef.current) {
        addDockPanel(nextApi, spec, { tools: currentTools, warnedToolIds });
      }
    }
    setApi(nextApi);
    onReadyRef.current?.(nextApi);
  }, []);

  // Live-controlled mode: re-apply the layout when the prop changes after
  // mount. Structural compare (JSON.stringify) so the consumer echoing
  // onLayoutChange back into this prop does NOT produce a fromJSON ⇒
  // onDidLayoutChange ⇒ onLayoutChange ⇒ fromJSON loop.
  React.useEffect(() => {
    if (!api || layout === undefined) return;
    const next = JSON.stringify(layout);
    if (next === lastSyncedJsonRef.current) return;
    lastSyncedJsonRef.current = next;
    try {
      api.fromJSON(layout);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[shell-system] DockSurface: layout update fromJSON failed, clearing layout.', err);
      }
      lastSyncedJsonRef.current = undefined;
      api.clear();
    }
  }, [api, layout]);

  // Forward layout deltas. Suppress emissions whose snapshot matches the
  // last applied/emitted snapshot — that is the dockview-internal echo
  // produced by our own fromJSON call above.
  React.useEffect(() => {
    if (!api) return;
    const disposable = api.onDidLayoutChange(() => {
      const snap = api.toJSON();
      const snapStr = JSON.stringify(snap);
      if (snapStr === lastSyncedJsonRef.current) return;
      lastSyncedJsonRef.current = snapStr;
      onLayoutChangeRef.current?.(snap);
    });
    return () => {
      disposable.dispose();
    };
  }, [api]);

  return (
    <div
      className={cx('shell-dock-surface', dockviewTokenBridge && 'shell-dockview-theme', className)}
      {...rest}
    >
      <DockviewReact components={components} onReady={handleReady} theme={dockviewTheme} />
    </div>
  );
}

function toDockviewPanelOptions(spec: DockPanelSpec): Parameters<DockviewApi['addPanel']>[0] {
  return {
    id: spec.id,
    component: spec.toolId,
    ...(spec.title !== undefined ? { title: spec.title } : { title: spec.id }),
    ...(spec.params !== undefined ? { params: spec.params as never } : {}),
    ...(spec.position
      ? {
          position: {
            referencePanel: spec.position.referencePanel,
            direction: spec.position.direction ?? 'within',
          },
        }
      : {}),
  };
}

function createToolAdapter(Tool: DockTool<unknown>): React.FunctionComponent<IDockviewPanelProps> {
  function DockSurfaceToolAdapter(props: IDockviewPanelProps) {
    const params = { instanceId: props.api.id, ...(props.params as Record<string, unknown> | undefined) };
    return <Tool params={params as unknown} />;
  }
  DockSurfaceToolAdapter.displayName = `DockSurfaceToolAdapter(${Tool.displayName ?? Tool.name})`;
  return DockSurfaceToolAdapter;
}

/* Re-exports for consumers using the imperative API. */
export type {
  DockviewApi,
  DockviewReadyEvent,
  DockviewTheme,
  IDockviewPanelProps,
} from 'dockview-react';
