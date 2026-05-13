import * as React from 'react';
import { cx } from '../internal/cx';
import {
  useSplitter,
  type SplitterAxis,
  type UseSplitterOptions,
  type UseSplitterResult,
} from './use-splitter';

export interface SplitterHandleProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'aria-orientation'> {
  /** Axis of resize. Determines cursor + ARIA orientation. */
  axis: SplitterAxis;
  /** True while a pointer drag is in progress (drives the active visual). */
  isDragging?: boolean;
}

/**
 * Splitter.Handle — the bare interactive handle element. Spread
 * `separatorProps` from `useSplitter` onto it and pass `axis` for styling +
 * ARIA orientation.
 *
 * For the most common two-pane case, use `<Splitter />` instead — it manages
 * the hook internally and only exposes `onChange`.
 */
export const SplitterHandle = React.forwardRef<HTMLDivElement, SplitterHandleProps>(
  function SplitterHandle({ axis, isDragging, className, ...props }, ref) {
    return (
      <div
        ref={ref}
        role="separator"
        aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
        data-axis={axis}
        data-dragging={isDragging ? 'true' : undefined}
        className={cx('shell-splitter-handle', className)}
        {...props}
      />
    );
  },
);

export interface SplitterProps extends UseSplitterOptions {
  /** Called with the current pixel position whenever it changes. */
  onChange?: (position: number) => void;
  /** Additional class names for the handle element. */
  className?: string;
  /** Accessible label for screen readers (e.g. "Resize left panel"). */
  'aria-label'?: string;
}

/**
 * Splitter — an accessible resizable divider for two-pane layouts.
 *
 * The component manages its own position state via `useSplitter`. Receive
 * position updates via `onChange`; pass the value to size sibling panes.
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
function SplitterRoot({ onChange, className, 'aria-label': ariaLabel, ...options }: SplitterProps) {
  const result: UseSplitterResult = useSplitter(options);
  const { position, separatorProps, isDragging } = result;

  React.useEffect(() => {
    onChange?.(position);
  }, [position, onChange]);

  return (
    <SplitterHandle
      axis={options.axis}
      isDragging={isDragging}
      className={className}
      aria-label={ariaLabel}
      {...separatorProps}
    />
  );
}

export const Splitter = Object.assign(SplitterRoot, {
  Handle: SplitterHandle,
});
