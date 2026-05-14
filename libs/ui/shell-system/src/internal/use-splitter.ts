import * as React from 'react';
import { useResizable } from 'react-resizable-layout';

export type SplitterAxis = 'x' | 'y';

export interface UseSplitterOptions {
  /** Axis of resize. `'x'` resizes width; `'y'` resizes height. */
  axis: SplitterAxis;
  /** Ref to the container that bounds the resize range. */
  containerRef?: React.RefObject<HTMLElement | null>;
  /** Disable resizing — handle becomes inert. */
  disabled?: boolean;
  /** Initial pixel position of the splitter (uncontrolled). */
  initial?: number;
  /** Minimum allowed pixel position. */
  min?: number;
  /** Maximum allowed pixel position. */
  max?: number;
  /** When true, position is measured from the opposite edge. */
  reverse?: boolean;
  /** Arrow-key step in pixels (default 10, inherited from react-resizable-layout). */
  step?: number;
  /** Shift+Arrow step in pixels (default 50, inherited from react-resizable-layout). */
  shiftStep?: number;
  /** Called when the user begins dragging. */
  onResizeStart?: (args: { position: number }) => void;
  /** Called when the user releases the drag. */
  onResizeEnd?: (args: { position: number }) => void;
  /**
   * Controlled position. When provided, the hook reports this value from
   * `position` and treats the consumer as the source of truth. `setPosition`
   * and gesture/keyboard interactions emit `onPositionChange` so the consumer
   * can mirror updates back into this prop. Pair with `onPositionChange`.
   */
  position?: number;
  /**
   * Fires on every committed position change — pointer drag, keyboard
   * (arrow/Home/End), and imperative `setPosition`. Required when using
   * controlled mode; useful in uncontrolled mode as a persistence hook.
   */
  onPositionChange?: (position: number) => void;
}

export interface UseSplitterResult {
  /** Current pixel position. */
  position: number;
  /** Position at the end of the most recent drag. */
  endPosition: number;
  /** True while a pointer drag is in progress. */
  isDragging: boolean;
  /** Spread onto the handle element to wire pointer + keyboard interactions. */
  separatorProps: React.ComponentPropsWithoutRef<'hr'>;
  /** Imperatively set the position. */
  setPosition: React.Dispatch<React.SetStateAction<number>>;
}

// Axis-aware "handled key" sets. When a splitter handle is focused, these keys
// belong to the splitter and the browser must NOT also act on them (e.g. scroll
// the nearest scrollable ancestor). Non-handled keys (Tab, Escape, axis-
// orthogonal arrows) propagate normally.
const HANDLED_KEYS_X: ReadonlySet<string> = new Set([
  'ArrowLeft',
  'Left',
  'ArrowRight',
  'Right',
  'Home',
  'End',
  'Enter',
]);
const HANDLED_KEYS_Y: ReadonlySet<string> = new Set([
  'ArrowUp',
  'Up',
  'ArrowDown',
  'Down',
  'Home',
  'End',
  'Enter',
]);

/**
 * useSplitter — headless resizable-divider hook. Wraps
 * `react-resizable-layout`'s `useResizable` with renamed types, adds
 * Home/End keyboard support (jump to `min` / `max`), and calls
 * `event.preventDefault()` on every splitter-handled key (including when
 * the splitter is disabled) so a focused handle never doubles as a page-
 * scroll trigger.
 *
 * Keyboard map (when the handle has focus):
 * - Arrow keys (axis-correct): move by `step` (default 10px)
 * - Shift + Arrow: move by `shiftStep` (default 50px)
 * - Home: jump to `min`
 * - End: jump to `max` (no-op when `max` is unbounded)
 * - Enter, double-click: reset to `initial`
 *
 * @example
 *   const { position, separatorProps, isDragging } = useSplitter({
 *     axis: 'x', initial: 240, min: 160, max: 480,
 *   });
 *   return (
 *     <div style={{ display: 'flex' }}>
 *       <aside style={{ width: position }}>{left}</aside>
 *       <Splitter.Handle axis="x" isDragging={isDragging} {...separatorProps} />
 *       <main style={{ flex: 1 }}>{right}</main>
 *     </div>
 *   );
 */
export function useSplitter(options: UseSplitterOptions): UseSplitterResult {
  const result = useResizable(options as never);
  const { axis, min, max, disabled, position: controlledPosition, onPositionChange } = options;
  const isControlled = controlledPosition !== undefined;

  // Latest callback in a ref so identity changes never trigger emissions.
  const onPositionChangeRef = React.useRef(onPositionChange);
  onPositionChangeRef.current = onPositionChange;

  // Track the last value we emitted to avoid duplicate fires on mount and
  // on StrictMode double-invocation. Seed with the current internal position.
  const lastEmittedRef = React.useRef<number>(result.position);

  React.useEffect(() => {
    if (result.position !== lastEmittedRef.current) {
      lastEmittedRef.current = result.position;
      onPositionChangeRef.current?.(result.position);
    }
  }, [result.position]);

  const reportedPosition = isControlled ? controlledPosition : result.position;

  const setPosition = React.useCallback<React.Dispatch<React.SetStateAction<number>>>(
    (value) => {
      const current = isControlled ? controlledPosition : result.position;
      const next = typeof value === 'function' ? value(current) : value;
      if (isControlled) {
        // Consumer owns position — emit and let them mirror it back via props.
        // Skip the lastEmittedRef bookkeeping; the effect above is the
        // single source for dedupe and only watches result.position.
        if (next !== current) {
          onPositionChangeRef.current?.(next);
        }
      } else {
        // Uncontrolled: drive react-resizable-layout's internal state. The
        // effect above will emit onPositionChange after the re-render.
        result.setPosition(next);
      }
    },
    [isControlled, controlledPosition, result],
  );

  const wrappedOnKeyDown = React.useCallback<React.KeyboardEventHandler<HTMLElement>>(
    (event) => {
      const handled = axis === 'x' ? HANDLED_KEYS_X.has(event.key) : HANDLED_KEYS_Y.has(event.key);
      if (!handled) {
        return;
      }

      // Splitter-handled key. Consume it before any action so the browser
      // does not also scroll on Arrow/Home/End/Enter, even when disabled.
      event.preventDefault();

      if (disabled) {
        return;
      }

      if (event.key === 'Home') {
        setPosition(min ?? 0);
        return;
      }
      if (event.key === 'End') {
        if (max !== undefined && Number.isFinite(max)) {
          setPosition(max);
        }
        return;
      }

      // Arrow keys + Enter: delegate to react-resizable-layout's handler in
      // uncontrolled mode. In controlled mode, route through setPosition so
      // the consumer is informed of the requested next value.
      if (isControlled) {
        // Compute the next position the way react-resizable-layout would
        // (step size + reverse), starting from the reported position.
        const stepSize = event.shiftKey ? (options.shiftStep ?? 50) : (options.step ?? 10);
        const reverse = options.reverse ?? false;
        const decrement =
          (event.key === 'ArrowLeft' ||
            event.key === 'Left' ||
            event.key === 'ArrowUp' ||
            event.key === 'Up') !== reverse;
        const delta = decrement ? -stepSize : stepSize;
        const candidate = (reportedPosition ?? 0) + delta;
        const clampMin = min ?? 0;
        const clampMax = max !== undefined && Number.isFinite(max) ? max : Infinity;
        const clamped = Math.min(Math.max(candidate, clampMin), clampMax);
        if (event.key === 'Enter') {
          setPosition(options.initial ?? clampMin);
        } else {
          setPosition(clamped);
        }
        return;
      }
      result.separatorProps.onKeyDown?.(event as unknown as React.KeyboardEvent<HTMLHRElement>);
    },
    [
      axis,
      disabled,
      result,
      min,
      max,
      isControlled,
      reportedPosition,
      setPosition,
      options.step,
      options.shiftStep,
      options.reverse,
      options.initial,
    ],
  );

  const separatorProps: React.ComponentPropsWithoutRef<'hr'> = {
    ...result.separatorProps,
    onKeyDown: wrappedOnKeyDown,
  };

  return {
    position: reportedPosition,
    endPosition: result.endPosition,
    isDragging: result.isDragging,
    separatorProps,
    setPosition,
  };
}
