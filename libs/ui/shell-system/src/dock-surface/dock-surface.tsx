import * as React from 'react';
import {
  DockviewReact,
  type DockviewApi,
  type DockviewReadyEvent,
  type IDockviewPanelProps,
} from 'dockview-react';
import { cx } from '../internal/cx';

/**
 * Tool component shape. Tools receive ONLY a `params` prop — they never see
 * the Dockview API. The DockSurface internally adapts each registered tool
 * into a Dockview-compatible component.
 */
export type DockTool<TParams = unknown> = React.FunctionComponent<{ params: TParams }>;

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
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * Registry of tool components keyed by id. Each tool receives a
   * `params` prop matching `DockTool<TParams>`. Tools are wrapped in an
   * internal adapter so they stay Dockview-agnostic.
   */
  tools: Record<string, DockTool<any>>;
  /**
   * Declarative initial layout — added once when the Dockview API is ready.
   * For more advanced layouts (floating groups, popout windows, saved
   * sessions via `fromJSON`), use the `onReady` escape hatch.
   */
  initialLayout?: DockPanelSpec[];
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
  tools,
  initialLayout,
  onReady,
  className,
  ...rest
}: DockSurfaceProps) {
  const components = React.useMemo(() => {
    const map: Record<string, React.FunctionComponent<IDockviewPanelProps>> = {};
    for (const [id, Tool] of Object.entries(tools)) {
      map[id] = createToolAdapter(Tool);
    }
    return map;
  }, [tools]);

  const handleReady = React.useCallback(
    (event: DockviewReadyEvent) => {
      const { api } = event;
      if (initialLayout) {
        for (const spec of initialLayout) {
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
          api.addPanel(options);
        }
      }
      onReady?.(api);
    },
    [initialLayout, onReady],
  );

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
