import * as React from 'react';
import { cx } from '../internal/cx';
import { Slot } from '../internal/slot';
import {
  useSplitter,
  type SplitterAxis,
  type UseSplitterOptions,
  type UseSplitterResult,
} from '../internal/use-splitter';

export interface SplitterHandleProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'aria-orientation'> {
  /** Axis of resize. Determines cursor + ARIA orientation. */
  axis: SplitterAxis;
  /** True while a pointer drag is in progress (drives the active visual). */
  isDragging?: boolean;
  /**
   * When true, render the single child element (with handle classes +
   * ARIA / data attributes merged) instead of a default `<div>`. Pass to
   * compose with a custom drag handle element while inheriting the
   * splitter wiring.
   */
  asChild?: boolean;
}

/**
 * Splitter.Handle — the bare interactive handle element. Spread
 * `separatorProps` from `useSplitter` onto it and pass `axis` for styling +
 * ARIA orientation.
 *
 * For the most common two-pane case, use `<Splitter />` instead — it manages
 * the hook internally and only exposes `onChange`.
 *
 * Focus: the handle is keyboard-focusable by default (`tabIndex={0}`). When
 * the spread props mark the handle disabled (`aria-disabled="true"`), it is
 * taken out of the tab order (`tabIndex={-1}`). Consumers can override either
 * default by passing an explicit `tabIndex` prop.
 */
export const SplitterHandle = React.forwardRef<HTMLDivElement, SplitterHandleProps>(
  function SplitterHandle({ asChild, axis, isDragging, className, ...props }, ref) {
    const isDisabled = props['aria-disabled'] === 'true' || props['aria-disabled'] === true;
    const defaultTabIndex = isDisabled ? -1 : 0;
    const commonProps = {
      role: 'separator' as const,
      'aria-orientation': (axis === 'x' ? 'vertical' : 'horizontal') as
        | 'vertical'
        | 'horizontal',
      'data-axis': axis,
      'data-dragging': isDragging ? 'true' : undefined,
      className: cx('shell-splitter-handle', className),
      tabIndex: defaultTabIndex,
      ...props,
    };
    if (asChild) {
      return (
        <Slot
          ref={ref as React.Ref<HTMLElement>}
          {...(commonProps as unknown as React.HTMLAttributes<HTMLElement>)}
        />
      );
    }
    return <div ref={ref} {...commonProps} />;
  },
);

export interface SplitterProps extends UseSplitterOptions {
  /**
   * Called with the current pixel position whenever it changes. Equivalent
   * to passing `onPositionChange` through `UseSplitterOptions`; both fire on
   * the same trigger, so prefer one or the other (not both).
   */
  onChange?: (position: number) => void;
  /** Additional class names for the handle element. */
  className?: string;
  /** Accessible label for screen readers (e.g. "Resize left panel"). */
  'aria-label'?: string;
  /**
   * Explicit tabIndex passthrough for the handle. Defaults are managed by
   * SplitterHandle (0 when interactive, -1 when disabled); pass this to
   * override.
   */
  tabIndex?: number;
}

/**
 * Splitter — an accessible resizable divider for two-pane layouts.
 *
 * The component manages its own position state via `useSplitter`. Receive
 * position updates via `onChange`; pass the value to size sibling panes.
 *
 * onChange contract: fires exactly once per actual position change (from
 * arrow keys, Home/End, or pointer drag). Does NOT fire on mount, on
 * StrictMode double-invocation, or when only the `onChange` callback
 * identity changes between renders.
 *
 * @example
 *   const [size, setSize] = useState(240);
 *   return (
 *     <div style={{ display: 'grid', gridTemplateColumns: `${size}px 1fr` }}>
 *       <aside>{left}</aside>
 *       <Splitter axis="x" initial={240} min={160} max={480} onChange={setSize} />
 *       <main>{right}</main>
 *     </div>
 *   );
 */
function SplitterRoot({
  onChange,
  className,
  'aria-label': ariaLabel,
  tabIndex,
  ...options
}: SplitterProps) {
  const result: UseSplitterResult = useSplitter(options);
  const { position, separatorProps, isDragging } = result;

  // Keep the latest onChange in a ref so callback-identity changes never
  // trigger emissions on their own. Synced inline so concurrent renders
  // pick up the freshest callback before the emission effect runs.
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  // Track the last value we emitted. Initialize to the current position so
  // we do NOT emit on mount (or on StrictMode mount→unmount→mount replays).
  const lastEmittedRef = React.useRef<number>(position);

  React.useEffect(() => {
    if (position !== lastEmittedRef.current) {
      lastEmittedRef.current = position;
      onChangeRef.current?.(position);
    }
  }, [position]);

  return (
    <SplitterHandle
      axis={options.axis}
      isDragging={isDragging}
      className={className}
      aria-label={ariaLabel}
      {...separatorProps}
      {...(tabIndex !== undefined ? { tabIndex } : {})}
    />
  );
}

export const Splitter = Object.assign(SplitterRoot, {
  Handle: SplitterHandle,
});
