import * as React from 'react';
import { cx } from '../internal/cx';
import { useSplitter, type SplitterAxis } from '../internal/use-splitter';
import type { ModeConfig } from '../types/layout';
import { ShellModeContext, type UseModeResult } from './use-mode';

export type ShellRegion = 'top' | 'left' | 'right' | 'bottom' | 'footer';
export type ShellResizableRegion = 'top' | 'left' | 'right' | 'bottom';

export interface ShellSizes {
  top: number;
  left: number;
  right: number;
  bottom: number;
  footer: number;
}

export interface ShellCollapsed {
  top: boolean;
  left: boolean;
  right: boolean;
  bottom: boolean;
  footer: boolean;
}

export interface UseShellResult {
  /** Current pixel sizes (0 when collapsed or unconfigured). */
  sizes: ShellSizes;
  /** Per-region collapsed state. */
  collapsed: ShellCollapsed;
  /** Imperatively resize a resizable region. Ignored for 'footer'. */
  setSize: (region: ShellRegion, value: number) => void;
  /** Set the collapsed state of a region. */
  setCollapsed: (region: ShellRegion, value: boolean) => void;
  /** Convenience: flip the collapsed state of a region. */
  toggle: (region: ShellRegion) => void;
}

interface InternalShellContext extends UseShellResult {
  edgeProps: Record<ShellResizableRegion, React.ComponentPropsWithoutRef<'hr'>>;
  edgeDragging: Record<ShellResizableRegion, boolean>;
}

const ShellContext = React.createContext<InternalShellContext | null>(null);

function useShellContext(): InternalShellContext {
  const ctx = React.useContext(ShellContext);
  if (!ctx) {
    throw new Error('useShell / Shell.* must be used inside <Shell>');
  }
  return ctx;
}

/**
 * useShell — read the current Shell's sizes, collapsed state, and setters.
 *
 * Must be called inside a `<Shell>` subtree. Common patterns:
 * - Sidebar toggle: `useShell().toggle('left')`
 * - Programmatic resize: `useShell().setSize('left', 320)`
 * - Conditional rendering based on layout: `if (useShell().collapsed.right) ...`
 */
export function useShell(): UseShellResult {
  const { sizes, collapsed, setSize, setCollapsed, toggle } = useShellContext();
  return { sizes, collapsed, setSize, setCollapsed, toggle };
}

const DEFAULT_SIZES: ShellSizes = {
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  footer: 0,
};

const DEFAULT_COLLAPSED: ShellCollapsed = {
  top: false,
  left: false,
  right: false,
  bottom: false,
  footer: false,
};

export interface ShellProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Initial pixel sizes for each region. Omitted regions default to 0. */
  defaultSizes?: Partial<ShellSizes>;
  /** Initial collapsed state per region. */
  defaultCollapsed?: Partial<ShellCollapsed>;
  /**
   * Controlled pixel sizes. When a region's key is present, that edge is
   * controlled — internal state is overridden and `onSizesChange` is the
   * only path the consumer learns about new values. Mix freely with
   * `defaultSizes` for partially-controlled setups (e.g. control only `left`).
   */
  sizes?: Partial<ShellSizes>;
  /**
   * Fires on every committed size change for any controlled or uncontrolled
   * edge. Receives the full `ShellSizes` snapshot — wire to persistence.
   */
  onSizesChange?: (sizes: ShellSizes) => void;
  /**
   * Controlled collapsed flags. When a region's key is present, that
   * region's collapse state is controlled — internal toggle is overridden
   * and `onCollapsedChange` is the only path the consumer learns about it.
   */
  collapsed?: Partial<ShellCollapsed>;
  /** Fires on collapsed-state changes with the full snapshot. */
  onCollapsedChange?: (collapsed: ShellCollapsed) => void;
  /**
   * Named-layout / focus-mode registry. Each mode supplies an optional
   * `layout` (consumer applies it via the controlled `sizes`/`collapsed`
   * props), an optional `actions` map (named callables surfaced via
   * `useMode().actions`), and optional `onEnter`/`onExit` lifecycle hooks
   * fired automatically on `activeMode` change.
   */
  modes?: Record<string, ModeConfig>;
  /** Controlled active mode id. Pair with `onActiveModeChange`. */
  activeMode?: string;
  /** Uncontrolled initial active mode id. */
  defaultActiveMode?: string;
  /** Fires when the active mode changes. */
  onActiveModeChange?: (modeId: string) => void;
  /** Min size for the left region's drag range. */
  minLeft?: number;
  /** Max size for the left region's drag range. */
  maxLeft?: number;
  /** Min size for the right region's drag range. */
  minRight?: number;
  /** Max size for the right region's drag range. */
  maxRight?: number;
  /** Min size for the top region's drag range. */
  minTop?: number;
  /** Max size for the top region's drag range. */
  maxTop?: number;
  /** Min size for the bottom region's drag range. */
  minBottom?: number;
  /** Max size for the bottom region's drag range. */
  maxBottom?: number;
  /**
   * Optional ref to the underlying Shell root `<div>`. Forwarded alongside
   * the internal ref used to bound edge-resizer drag math so consumers can
   * measure or scroll the root themselves.
   */
  elementRef?: React.Ref<HTMLDivElement>;
}

function setRef<T>(ref: React.Ref<T> | undefined, value: T | null): void {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/**
 * Shell — CSS Grid scaffold with named regions (top, left, center, right,
 * bottom, footer). Compose with `Shell.Top`, `Shell.Left`, etc. Each region
 * collapses to 0 width/height when its size is 0 or its collapsed state is
 * true. Edge resizers between resizable regions are wired through
 * `useSplitter` for keyboard a11y.
 *
 * @example
 *   <Shell defaultSizes={{ top: 32, left: 240, right: 280, bottom: 200 }}>
 *     <Shell.Top><Toolbar>...</Toolbar></Shell.Top>
 *     <Shell.Left><Panel>{filetree}</Panel></Shell.Left>
 *     <Shell.Center>{editor}</Shell.Center>
 *     <Shell.Right><Panel>{inspector}</Panel></Shell.Right>
 *     <Shell.Bottom><Panel>{console}</Panel></Shell.Bottom>
 *     <Shell.Footer><StatusBar /></Shell.Footer>
 *   </Shell>
 */
function ShellRoot({
  defaultSizes,
  defaultCollapsed,
  sizes: controlledSizes,
  onSizesChange,
  collapsed: controlledCollapsed,
  onCollapsedChange,
  modes,
  activeMode: controlledActiveMode,
  defaultActiveMode,
  onActiveModeChange,
  minTop = 0,
  maxTop = 400,
  minLeft = 120,
  maxLeft = 600,
  minRight = 120,
  maxRight = 600,
  minBottom = 0,
  maxBottom = 600,
  className,
  style,
  elementRef,
  children,
  ...props
}: ShellProps) {
  // Nullish-coalesce per key so that a consumer passing `{ left: undefined }`
  // (typical when restoring from optional/persisted state) does not overwrite
  // the 0 default with `undefined` and bypass the min-coercion check below.
  const initialSizes: ShellSizes = {
    top: defaultSizes?.top ?? DEFAULT_SIZES.top,
    left: defaultSizes?.left ?? DEFAULT_SIZES.left,
    right: defaultSizes?.right ?? DEFAULT_SIZES.right,
    bottom: defaultSizes?.bottom ?? DEFAULT_SIZES.bottom,
    footer: defaultSizes?.footer ?? DEFAULT_SIZES.footer,
  };
  const initialCollapsed: ShellCollapsed = {
    top: defaultCollapsed?.top ?? DEFAULT_COLLAPSED.top,
    left: defaultCollapsed?.left ?? DEFAULT_COLLAPSED.left,
    right: defaultCollapsed?.right ?? DEFAULT_COLLAPSED.right,
    bottom: defaultCollapsed?.bottom ?? DEFAULT_COLLAPSED.bottom,
    footer: defaultCollapsed?.footer ?? DEFAULT_COLLAPSED.footer,
  };

  const [internalCollapsed, setInternalCollapsedState] =
    React.useState<ShellCollapsed>(initialCollapsed);

  // Per-region merge: controlled key wins, internal fills the rest. Memoized
  // so callbacks/memos downstream can depend on the reference cleanly.
  const collapsed = React.useMemo<ShellCollapsed>(
    () => ({
      top: controlledCollapsed?.top ?? internalCollapsed.top,
      left: controlledCollapsed?.left ?? internalCollapsed.left,
      right: controlledCollapsed?.right ?? internalCollapsed.right,
      bottom: controlledCollapsed?.bottom ?? internalCollapsed.bottom,
      footer: controlledCollapsed?.footer ?? internalCollapsed.footer,
    }),
    [
      controlledCollapsed?.top,
      controlledCollapsed?.left,
      controlledCollapsed?.right,
      controlledCollapsed?.bottom,
      controlledCollapsed?.footer,
      internalCollapsed.top,
      internalCollapsed.left,
      internalCollapsed.right,
      internalCollapsed.bottom,
      internalCollapsed.footer,
    ],
  );

  // Latest onSizesChange in a ref so callback identity doesn't trigger re-emit.
  const onSizesChangeRef = React.useRef(onSizesChange);
  onSizesChangeRef.current = onSizesChange;
  // Holds the last full sizes snapshot we know about; updated on every render
  // so individual edge onPositionChange callbacks can emit a complete object.
  const sizesRef = React.useRef<ShellSizes>(initialSizes);

  const emitSize = React.useCallback((region: ShellResizableRegion, next: number) => {
    const merged: ShellSizes = { ...sizesRef.current, [region]: next };
    sizesRef.current = merged;
    onSizesChangeRef.current?.(merged);
  }, []);

  // Ref to the Shell root <div>. Passed as containerRef to every edge's
  // useSplitter so drag math is shell-relative, not viewport-relative.
  // Also forwarded to consumers via the optional elementRef prop.
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const callbackRef = React.useCallback(
    (el: HTMLDivElement | null) => {
      rootRef.current = el;
      setRef(elementRef, el);
    },
    [elementRef],
  );

  // One useSplitter per resizable edge. `reverse: true` on right + bottom
  // measures the position from the opposite edge so dragging toward the
  // center always means "shrink this region."
  //
  // When a region's initial size is 0 (omitted by the consumer), we clamp the
  // splitter's `min` to 0 too. Otherwise react-resizable-layout's internal
  // `Math.min(Math.max(initial, min), max)` would snap the clamped initial up
  // to `min` and reserve a track in the grid for a region the consumer never
  // asked to render.
  const topEdge = useSplitter({
    axis: 'y',
    containerRef: rootRef,
    initial: initialSizes.top,
    min: initialSizes.top === 0 ? 0 : minTop,
    max: maxTop,
    position: controlledSizes?.top,
    onPositionChange: (n) => {
      emitSize('top', n);
    },
  });
  const leftEdge = useSplitter({
    axis: 'x',
    containerRef: rootRef,
    initial: initialSizes.left,
    min: initialSizes.left === 0 ? 0 : minLeft,
    max: maxLeft,
    position: controlledSizes?.left,
    onPositionChange: (n) => {
      emitSize('left', n);
    },
  });
  const rightEdge = useSplitter({
    axis: 'x',
    containerRef: rootRef,
    initial: initialSizes.right,
    min: initialSizes.right === 0 ? 0 : minRight,
    max: maxRight,
    reverse: true,
    position: controlledSizes?.right,
    onPositionChange: (n) => {
      emitSize('right', n);
    },
  });
  const bottomEdge = useSplitter({
    axis: 'y',
    containerRef: rootRef,
    initial: initialSizes.bottom,
    min: initialSizes.bottom === 0 ? 0 : minBottom,
    max: maxBottom,
    reverse: true,
    position: controlledSizes?.bottom,
    onPositionChange: (n) => {
      emitSize('bottom', n);
    },
  });

  const footerSize = collapsed.footer ? 0 : (controlledSizes?.footer ?? initialSizes.footer);

  // Derived sizes — collapsed regions render at 0. Memoized so the context
  // value below is stable when scalar inputs are.
  const sizes = React.useMemo<ShellSizes>(
    () => ({
      top: collapsed.top ? 0 : topEdge.position,
      left: collapsed.left ? 0 : leftEdge.position,
      right: collapsed.right ? 0 : rightEdge.position,
      bottom: collapsed.bottom ? 0 : bottomEdge.position,
      footer: footerSize,
    }),
    [
      collapsed,
      topEdge.position,
      leftEdge.position,
      rightEdge.position,
      bottomEdge.position,
      footerSize,
    ],
  );
  sizesRef.current = sizes;

  const setSize = React.useCallback(
    (region: ShellRegion, value: number) => {
      switch (region) {
        case 'top':
          topEdge.setPosition(value);
          break;
        case 'left':
          leftEdge.setPosition(value);
          break;
        case 'right':
          rightEdge.setPosition(value);
          break;
        case 'bottom':
          bottomEdge.setPosition(value);
          break;
        case 'footer':
          // Footer height is fixed by design.
          break;
      }
    },
    [topEdge, leftEdge, rightEdge, bottomEdge],
  );

  // Per-region control: `controlledCollapsed.<region>` wins on render (see
  // merge above), so internal state for a controlled region is dead and we
  // skip the setState. For uncontrolled regions we update internal state so
  // a parent that didn't pass a key for that region still sees the toggle
  // commit. `onCollapsedChange` always fires with the full next snapshot,
  // matching the prop's documented "fires on collapsed-state changes" — so
  // uncontrolled consumers can persist layout from a single callback.
  const setCollapsed = React.useCallback(
    (region: ShellRegion, value: boolean) => {
      const next: ShellCollapsed = { ...collapsed, [region]: value };
      if (controlledCollapsed?.[region] === undefined) {
        setInternalCollapsedState((c) => ({ ...c, [region]: value }));
      }
      onCollapsedChange?.(next);
    },
    [controlledCollapsed, onCollapsedChange, collapsed],
  );

  const toggle = React.useCallback(
    (region: ShellRegion) => {
      const value = !collapsed[region];
      const next: ShellCollapsed = { ...collapsed, [region]: value };
      if (controlledCollapsed?.[region] === undefined) {
        setInternalCollapsedState((c) => ({ ...c, [region]: value }));
      }
      onCollapsedChange?.(next);
    },
    [controlledCollapsed, onCollapsedChange, collapsed],
  );

  const ctx: InternalShellContext = React.useMemo(
    () => ({
      sizes,
      collapsed,
      setSize,
      setCollapsed,
      toggle,
      edgeProps: {
        top: topEdge.separatorProps,
        left: leftEdge.separatorProps,
        right: rightEdge.separatorProps,
        bottom: bottomEdge.separatorProps,
      },
      edgeDragging: {
        top: topEdge.isDragging,
        left: leftEdge.isDragging,
        right: rightEdge.isDragging,
        bottom: bottomEdge.isDragging,
      },
    }),
    [
      sizes,
      collapsed,
      setSize,
      setCollapsed,
      toggle,
      topEdge.separatorProps,
      leftEdge.separatorProps,
      rightEdge.separatorProps,
      bottomEdge.separatorProps,
      topEdge.isDragging,
      leftEdge.isDragging,
      rightEdge.isDragging,
      bottomEdge.isDragging,
    ],
  );

  // ────────────────────────────── Modes ──────────────────────────────────
  const isActiveModeControlled = controlledActiveMode !== undefined;
  const [internalActiveMode, setInternalActiveMode] = React.useState<string | undefined>(
    defaultActiveMode,
  );
  const activeMode = isActiveModeControlled ? controlledActiveMode : internalActiveMode;

  const onActiveModeChangeRef = React.useRef(onActiveModeChange);
  onActiveModeChangeRef.current = onActiveModeChange;
  const modesRef = React.useRef(modes);
  modesRef.current = modes;
  // Seed with `undefined` so the change-detection effect below fires the
  // initial mode's onEnter on first run. This is a single effect — no
  // separate once-effect — so StrictMode's double-mount cannot fire
  // onEnter twice (refs persist across the dev remount cycle).
  const prevActiveModeRef = React.useRef<string | undefined>(undefined);

  // Fire lifecycle hooks when the active mode changes. The previous mode's
  // onExit fires BEFORE the next mode's onEnter, exactly once each per
  // transition. On the very first run (prev === undefined), only the
  // initial mode's onEnter fires (no prior exit).
  React.useEffect(() => {
    const prev = prevActiveModeRef.current;
    if (prev === activeMode) return;
    prevActiveModeRef.current = activeMode;
    const currentModes = modesRef.current;
    if (prev !== undefined && currentModes?.[prev]?.onExit) {
      currentModes[prev].onExit();
    }
    if (activeMode !== undefined && currentModes?.[activeMode]?.onEnter) {
      currentModes[activeMode].onEnter();
    }
  }, [activeMode]);

  // Dev-mode safety net: warn when `activeMode` references a mode id that
  // is missing from the `modes` registry. Silently producing `undefined`
  // actions is exactly the kind of contract drift that consumers hit late.
  if (process.env.NODE_ENV !== 'production') {
    if (activeMode !== undefined && modes !== undefined && !(activeMode in modes)) {
      console.warn(
        `[shell-system] Shell: activeMode '${activeMode}' is not in modes. ` +
          `Registered modes: ${Object.keys(modes).join(', ') || '(none)'}`,
      );
    }
  }

  const setActiveMode = React.useCallback(
    (modeId: string) => {
      if (isActiveModeControlled) {
        onActiveModeChangeRef.current?.(modeId);
      } else {
        setInternalActiveMode(modeId);
        onActiveModeChangeRef.current?.(modeId);
      }
    },
    [isActiveModeControlled],
  );

  const modeCtx: UseModeResult = React.useMemo(() => {
    const mode = activeMode !== undefined ? modes?.[activeMode] : undefined;
    return {
      activeMode,
      setActiveMode,
      actions: mode?.actions ?? {},
      mode,
    };
  }, [activeMode, modes, setActiveMode]);

  const gridTemplateColumns = `${sizes.left}px 1fr ${sizes.right}px`;
  const gridTemplateRows = `${sizes.top}px 1fr ${sizes.bottom}px ${sizes.footer}px`;

  return (
    <ShellContext.Provider value={ctx}>
      <ShellModeContext.Provider value={modeCtx}>
        <div
          ref={callbackRef}
          className={cx('shell', className)}
          style={{ gridTemplateColumns, gridTemplateRows, ...style }}
          {...props}
        >
          {children}
        </div>
      </ShellModeContext.Provider>
    </ShellContext.Provider>
  );
}

interface ShellEdgeProps {
  region: ShellResizableRegion;
}

function ShellEdge({ region }: ShellEdgeProps) {
  const { edgeProps, edgeDragging } = useShellContext();
  const axis: SplitterAxis = region === 'left' || region === 'right' ? 'x' : 'y';
  const ariaOrientation = axis === 'x' ? 'vertical' : 'horizontal';
  const props = edgeProps[region];
  return (
    <div
      role="separator"
      aria-orientation={ariaOrientation}
      data-axis={axis}
      data-region={region}
      data-dragging={edgeDragging[region] ? 'true' : undefined}
      tabIndex={0}
      className="shell-edge"
      {...props}
    />
  );
}

/**
 * Tags Shell regions are allowed to render as. The default for each region
 * is a semantic HTML5 landmark, but consumers can override via `as` — common
 * when nesting one Shell inside another (a page already has a `<main>`, an
 * embedded shell should use `<div>` or `<section>` to avoid duplicate
 * landmarks). Constrained to layout-appropriate elements so the prop can't
 * land on something nonsensical like `<tr>` or `<option>`.
 */
export type ShellRegionElement = 'header' | 'aside' | 'main' | 'footer' | 'section' | 'div';

export type ShellRegionProps = React.HTMLAttributes<HTMLElement> & {
  /**
   * Override the rendered element. Defaults per region:
   *   Top → 'header', Left/Right/Bottom → 'aside', Center → 'main',
   *   Footer → 'footer'.
   * Use `'div'` or `'section'` for nested-shell scenarios where the
   * default landmark would duplicate one already on the page.
   */
  as?: ShellRegionElement;
};

// Each region renders a semantic HTML5 landmark by default so screen readers
// can navigate the shell skeleton structurally:
//   Top    -> <header>  (banner)
//   Left   -> <aside>   (complementary)
//   Right  -> <aside>   (complementary)
//   Center -> <main>    (main)
//   Bottom -> <aside>   (complementary — auxiliary panel like terminal/output)
//   Footer -> <footer>  (contentinfo — statusbar)
// Each region accepts `as` to override the rendered element when the default
// landmark would conflict with an outer page or shell.

function ShellTop({ as = 'header', className, children, ...props }: ShellRegionProps) {
  const { sizes } = useShellContext();
  if (sizes.top === 0) return null;
  const Element = as;
  return (
    <Element
      data-region="top"
      className={cx('shell-region', 'shell-region-top', className)}
      {...props}
    >
      {children}
      <ShellEdge region="top" />
    </Element>
  );
}

function ShellLeft({ as = 'aside', className, children, ...props }: ShellRegionProps) {
  const { sizes } = useShellContext();
  if (sizes.left === 0) return null;
  const Element = as;
  return (
    <Element
      data-region="left"
      className={cx('shell-region', 'shell-region-left', className)}
      {...props}
    >
      {children}
      <ShellEdge region="left" />
    </Element>
  );
}

function ShellRight({ as = 'aside', className, children, ...props }: ShellRegionProps) {
  const { sizes } = useShellContext();
  if (sizes.right === 0) return null;
  const Element = as;
  return (
    <Element
      data-region="right"
      className={cx('shell-region', 'shell-region-right', className)}
      {...props}
    >
      {children}
      <ShellEdge region="right" />
    </Element>
  );
}

function ShellCenter({ as = 'main', className, children, ...props }: ShellRegionProps) {
  const Element = as;
  return (
    <Element
      data-region="center"
      className={cx('shell-region', 'shell-region-center', className)}
      {...props}
    >
      {children}
    </Element>
  );
}

function ShellBottom({ as = 'aside', className, children, ...props }: ShellRegionProps) {
  const { sizes } = useShellContext();
  if (sizes.bottom === 0) return null;
  const Element = as;
  return (
    <Element
      data-region="bottom"
      className={cx('shell-region', 'shell-region-bottom', className)}
      {...props}
    >
      {children}
      <ShellEdge region="bottom" />
    </Element>
  );
}

function ShellFooter({ as = 'footer', className, children, ...props }: ShellRegionProps) {
  const { sizes } = useShellContext();
  if (sizes.footer === 0) return null;
  const Element = as;
  return (
    <Element
      data-region="footer"
      className={cx('shell-region', 'shell-region-footer', className)}
      {...props}
    >
      {children}
    </Element>
  );
}

export const Shell = Object.assign(ShellRoot, {
  Top: ShellTop,
  Left: ShellLeft,
  Center: ShellCenter,
  Right: ShellRight,
  Bottom: ShellBottom,
  Footer: ShellFooter,
});
