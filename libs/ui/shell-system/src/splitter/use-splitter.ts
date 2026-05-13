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

/**
 * useSplitter — headless resizable-divider hook. Wraps
 * `react-resizable-layout`'s `useResizable` with renamed types and adds
 * Home/End keyboard support (jump to `min` / `max`) on top of the
 * arrows-and-Enter handling provided by the underlying library.
 *
 * Keyboard map (when the handle has focus):
 * - Arrow keys: move by `step` (default 10px)
 * - Shift + Arrow: move by `shiftStep` (default 50px)
 * - Home: jump to `min`
 * - End: jump to `max` (no-op if `max` is unbounded)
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
  const { min, max, disabled } = options;

  const wrappedOnKeyDown = React.useCallback<
    React.KeyboardEventHandler<HTMLElement>
  >(
    (event) => {
      // When disabled, no-op our custom Home/End handling. This matches the
      // existing behavior of react-resizable-layout's arrow-key handling,
      // which already respects `disabled`.
      if (disabled) {
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        result.setPosition(min ?? 0);
        return;
      }
      if (event.key === 'End' && max !== undefined && Number.isFinite(max)) {
        event.preventDefault();
        result.setPosition(max);
        return;
      }
      result.separatorProps.onKeyDown?.(
        event as unknown as React.KeyboardEvent<HTMLHRElement>,
      );
    },
    [result, min, max, disabled],
  );

  const separatorProps: React.ComponentPropsWithoutRef<'hr'> = {
    ...result.separatorProps,
    onKeyDown: wrappedOnKeyDown,
  };

  return {
    position: result.position,
    endPosition: result.endPosition,
    isDragging: result.isDragging,
    separatorProps,
    setPosition: result.setPosition,
  };
}
