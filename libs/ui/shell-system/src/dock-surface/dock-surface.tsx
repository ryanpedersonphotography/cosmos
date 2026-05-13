import * as React from 'react';
import {
  DockviewReact,
  type DockviewApi,
  type DockviewReadyEvent,
  type IDockviewPanelProps,
} from 'dockview-react';
import { cx } from '../internal/cx';
import type { SerializedDockLayout } from '../types/layout';

/**
 * Tool component shape. Tools receive ONLY a `params` prop — they never see
 * the Dockview API. The DockSurface internally adapts each registered tool
 * into a Dockview-compatible component.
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

export interface DockSurfaceProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'id'> {
  /**
   * Stable identifier used as the key when serializing this surface into a
   * `SerializedShellLayout.docks` map. Optional — only required for layout
   * persistence.
   */
  id?: string;
  /**
   * Registry of tool components keyed by id. Each tool receives a
   * `params` prop matching `DockTool<TParams>`. Tools are wrapped in an
   * internal adapter so they stay Dockview-agnostic.
   */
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
   *     every change to this prop
   *   - layout deltas (drag, tab reorder, group split) are reported via
   *     `onLayoutChange(api.toJSON())`
   * Consumer responsibility: ensure persisted layouts reference valid
   * `toolId`s registered in `tools`. The dev-mode unknown-toolId warn only
   * runs in the `initialLayout` path.
   */
  layout?: SerializedDockLayout;
  /**
   * Fires on every layout change (drag, tab reorder, group split, floating
   * group move, panel close, panel add). Receives the current full layout
   * snapshot — use directly to persist.
   */
  onLayoutChange?: (layout: SerializedDockLayout) => void;
  /** Imperative escape hatch — receives the live `DockviewApi`. */
  onReady?: (api: DockviewApi) => void;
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
  id: _id,
  tools,
  initialLayout,
  layout,
  onLayoutChange,
  onReady,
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
  const onLayoutChangeRef = React.useRef(onLayoutChange);
  onLayoutChangeRef.current = onLayoutChange;
  // Track the layout we most recently applied via fromJSON so we can skip
  // redundant re-applies when the consumer echoes the same snapshot back.
  const lastAppliedLayoutRef = React.useRef<SerializedDockLayout | undefined>(
    undefined,
  );

  const handleReady = React.useCallback(
    (event: DockviewReadyEvent) => {
      const { api: nextApi } = event;
      if (layout !== undefined) {
        lastAppliedLayoutRef.current = layout;
        nextApi.fromJSON(layout);
      } else if (initialLayout) {
        const warnedToolIds = new Set<string>();
        for (const spec of initialLayout) {
          if (!(spec.toolId in tools)) {
            if (
              process.env.NODE_ENV !== 'production' &&
              !warnedToolIds.has(spec.toolId)
            ) {
              warnedToolIds.add(spec.toolId);
              console.warn(
                `[shell-system] DockSurface: panel '${spec.id}' references unknown toolId '${spec.toolId}'. ` +
                  `Registered tools: ${Object.keys(tools).join(', ') || '(none)'}`,
              );
            }
            continue;
          }
          const options: Parameters<DockviewApi['addPanel']>[0] = {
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
          nextApi.addPanel(options);
        }
      }
      setApi(nextApi);
      onReady?.(nextApi);
    },
    [initialLayout, layout, onReady, tools],
  );

  // Live-controlled mode: re-apply the layout when the prop changes after
  // mount. Identity-compare so the consumer echoing onLayoutChange back into
  // this prop does not produce a fromJSON ⇒ onLayoutChange ⇒ fromJSON loop.
  React.useEffect(() => {
    if (!api || layout === undefined) return;
    if (lastAppliedLayoutRef.current === layout) return;
    lastAppliedLayoutRef.current = layout;
    api.fromJSON(layout);
  }, [api, layout]);

  // Forward layout deltas. Disposed on unmount or when the api swaps.
  React.useEffect(() => {
    if (!api) return;
    const disposable = api.onDidLayoutChange(() => {
      onLayoutChangeRef.current?.(api.toJSON());
    });
    return () => disposable.dispose();
  }, [api]);

  return (
    <div
      className={cx('shell-dock-surface', 'shell-dockview-theme', className)}
      {...rest}
    >
      <DockviewReact components={components} onReady={handleReady} />
    </div>
  );
}

function createToolAdapter(
  Tool: DockTool<unknown>,
): React.FunctionComponent<IDockviewPanelProps> {
  function DockSurfaceToolAdapter(props: IDockviewPanelProps) {
    return <Tool params={props.params} />;
  }
  DockSurfaceToolAdapter.displayName = `DockSurfaceToolAdapter(${
    Tool.displayName ?? Tool.name ?? 'Tool'
  })`;
  return DockSurfaceToolAdapter;
}

/* Re-exports for consumers using the imperative API. */
export type { DockviewApi, DockviewReadyEvent, IDockviewPanelProps } from 'dockview-react';
