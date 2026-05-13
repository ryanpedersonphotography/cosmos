import * as React from 'react';
import {
  Group,
  Panel,
  Separator,
  type GroupProps,
  type PanelProps,
} from 'react-resizable-panels';
import { cx } from '../internal/cx';

export type SplitSurfaceOrientation = 'horizontal' | 'vertical';

export interface SplitSurfaceProps
  extends Omit<GroupProps, 'children' | 'orientation'> {
  /** Resize axis. `'horizontal'` arranges panes left-to-right; `'vertical'`
   *  arranges them top-to-bottom. */
  orientation: SplitSurfaceOrientation;
  /** `<SplitSurface.Pane>` children. Separators are auto-injected between
   *  consecutive panes. */
  children?: React.ReactNode;
}

export interface SplitSurfacePaneProps extends Omit<PanelProps, 'children' | 'id'> {
  /** Required stable id — used for layout persistence and the imperative API. */
  id: string;
  children?: React.ReactNode;
}

/**
 * `SplitSurface.Pane` — a resizable pane inside a `<SplitSurface>`. Wraps
 * `react-resizable-panels`' `Panel` and applies the shell-system class. All
 * `Panel` props pass through: `defaultSize`, `minSize`, `maxSize`,
 * `collapsible`, `collapsedSize`, `disabled`, `groupResizeBehavior`,
 * `onResize`, `panelRef`, etc.
 *
 * Size values accept `number` (= pixels), unitless string `"NN"` or `"NN%"`
 * (= percentage), or any of `"NNpx" | "NNem" | "NNrem" | "NNvh" | "NNvw"`.
 */
function SplitSurfacePane({ className, ...props }: SplitSurfacePaneProps) {
  return <Panel className={cx('shell-split-surface-pane', className)} {...props} />;
}

/**
 * `SplitSurface` — an N-pane resizable group, wrapping `react-resizable-panels`'
 * `Group`. Separators are auto-injected between consecutive `SplitSurface.Pane`
 * children, so consumers compose `<SplitSurface><SplitSurface.Pane …/>×N</SplitSurface>`
 * directly without a separate handle element.
 *
 * Persistence: wire `useDefaultLayout` yourself and pass the returned
 * `defaultLayout` + `onLayoutChanged` into `SplitSurface` (also exported from
 * this module). For SSR / Next.js server components, see the
 * `react-resizable-panels-v4-reference.md` doc for the recommended pattern.
 *
 * Imperative control: pass a `groupRef` from `useGroupRef()` to access
 * `getLayout()` / `setLayout()`. Pass a `panelRef` on a Pane to access
 * `collapse()` / `expand()` / `resize()` / `getSize()` / `isCollapsed()`.
 *
 * @example
 *   <SplitSurface orientation="horizontal">
 *     <SplitSurface.Pane id="left" defaultSize="20%" minSize="160px">
 *       {sidebar}
 *     </SplitSurface.Pane>
 *     <SplitSurface.Pane id="center" defaultSize="60%">
 *       {editor}
 *     </SplitSurface.Pane>
 *     <SplitSurface.Pane id="right" defaultSize="20%" collapsible>
 *       {inspector}
 *     </SplitSurface.Pane>
 *   </SplitSurface>
 */
function SplitSurfaceRoot({
  orientation,
  className,
  children,
  ...groupProps
}: SplitSurfaceProps) {
  const paneElements: React.ReactElement[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement(child) && child.type === SplitSurfacePane) {
      paneElements.push(child);
    }
  });

  const interleaved: React.ReactNode[] = [];
  paneElements.forEach((pane, idx) => {
    if (idx > 0) {
      interleaved.push(
        <Separator
          key={`shell-split-surface-separator-${idx}`}
          className="shell-split-surface-separator"
        />,
      );
    }
    interleaved.push(pane);
  });

  return (
    <Group
      orientation={orientation}
      className={cx('shell-split-surface', className)}
      data-orientation={orientation}
      {...groupProps}
    >
      {interleaved}
    </Group>
  );
}

export const SplitSurface = Object.assign(SplitSurfaceRoot, {
  Pane: SplitSurfacePane,
});

/* Re-exports for consumer use — wire persistence, imperative refs, types. */
export {
  useDefaultLayout,
  useGroupRef,
  useGroupCallbackRef,
  usePanelRef,
  usePanelCallbackRef,
  isCoarsePointer,
} from 'react-resizable-panels';

export type {
  Layout,
  LayoutStorage,
  PanelSize,
  GroupImperativeHandle,
  PanelImperativeHandle,
} from 'react-resizable-panels';
