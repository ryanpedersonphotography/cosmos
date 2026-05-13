import * as React from 'react';
import {
  Group,
  Panel,
  Separator,
  type GroupProps,
  type Layout,
  type PanelProps,
} from 'react-resizable-panels';
import { cx } from '../internal/cx';

export type SplitSurfaceOrientation = 'horizontal' | 'vertical';

export interface SplitSurfaceProps
  extends Omit<GroupProps, 'children' | 'orientation' | 'onLayoutChange'> {
  /** Resize axis. `'horizontal'` arranges panes left-to-right; `'vertical'`
   *  arranges them top-to-bottom. */
  orientation: SplitSurfaceOrientation;
  /** `<SplitSurface.Pane>` children. Separators are auto-injected between
   *  consecutive panes. */
  children?: React.ReactNode;
  /**
   * Controlled-seed initial layout. When provided, supplies the
   * underlying `Group`'s `defaultLayout` — same shape as a saved snapshot.
   * For mid-life updates (e.g. switching modes), give the SplitSurface a
   * `key` keyed to the source-of-truth so React remounts with the new layout.
   * Use `useGroupRef()` + `groupRef.current?.setLayout()` for live imperative
   * control without remounting.
   */
  layout?: Layout;
  /**
   * Fires on layout settle. Alias for `react-resizable-panels`'
   * `onLayoutChanged` — the verb form matches the rest of the library's
   * controlled-prop callbacks (`onPositionChange`, `onSizesChange`, etc.).
   */
  onLayoutChange?: (layout: Layout) => void;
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
/**
 * Recursively flattens React fragments so that fragment-wrapped (or
 * conditionally-grouped) `<SplitSurface.Pane>` children are still discovered.
 * Without this, `React.Children.forEach` reports a Fragment as a single child
 * whose `.type` is the Fragment Symbol, and any panes inside it are silently
 * dropped.
 *
 * - null / false / true / undefined are skipped (preserves existing behavior).
 * - Pane elements are pushed onto `out`.
 * - Fragments are descended into recursively.
 * - Any other valid element triggers a clear dev-only error; in production we
 *   silently drop it to avoid crashing render.
 */
function flattenPanes(
  children: React.ReactNode,
  out: React.ReactElement[],
): void {
  React.Children.forEach(children, (child) => {
    if (child == null || typeof child === 'boolean') return;
    if (!React.isValidElement(child)) {
      if (process.env.NODE_ENV !== 'production') {
        throw new Error(
          `<SplitSurface> only accepts <SplitSurface.Pane> children (or Fragments thereof). Got: ${typeof child}`,
        );
      }
      return;
    }
    if (child.type === SplitSurfacePane) {
      out.push(child);
      return;
    }
    if (child.type === React.Fragment) {
      flattenPanes(
        (child.props as { children?: React.ReactNode }).children,
        out,
      );
      return;
    }
    if (process.env.NODE_ENV !== 'production') {
      const name =
        typeof child.type === 'string'
          ? child.type
          : ((child.type as { displayName?: string; name?: string })?.displayName ??
            (child.type as { name?: string })?.name ??
            'unknown');
      throw new Error(
        `<SplitSurface> only accepts <SplitSurface.Pane> children (or Fragments thereof). Got: <${name}>`,
      );
    }
  });
}

function SplitSurfaceRoot({
  orientation,
  className,
  children,
  layout,
  onLayoutChange,
  onLayoutChanged,
  defaultLayout,
  ...groupProps
}: SplitSurfaceProps) {
  const paneElements: React.ReactElement[] = [];
  flattenPanes(children, paneElements);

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

  // `layout` (our controlled-seed alias) wins over `defaultLayout` if both
  // are provided. Settle-time changes flow through both onLayoutChange (our
  // alias) and onLayoutChanged (passthrough) so consumers can use either.
  const handleLayoutChanged = React.useCallback(
    (next: Layout) => {
      onLayoutChange?.(next);
      onLayoutChanged?.(next);
    },
    [onLayoutChange, onLayoutChanged],
  );

  return (
    <Group
      orientation={orientation}
      className={cx('shell-split-surface', className)}
      data-orientation={orientation}
      defaultLayout={layout ?? defaultLayout}
      onLayoutChanged={handleLayoutChanged}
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
