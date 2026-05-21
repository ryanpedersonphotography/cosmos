import * as React from 'react';

import { computePosition } from './compute-position';
import type {
  ResolvedTooltipPlacement,
  TooltipPlacement,
  UseTooltipOptions,
  UseTooltipProps,
  UseTooltipResult,
  UseTooltipTriggerProps,
} from './types';

const DEFAULT_SHOW_DELAY_MS = 400;
const DEFAULT_HIDE_DELAY_MS = 100;
const TOOLTIP_OFFSET_PX = 8;

// Tagged no-op used as the initial value of `hideRef` before `hide` is
// wired up below. Declared as a named function so the empty-arrow-function
// lint rule doesn't have to wave its hands at an anonymous `() => {}`.
function noop(): void {
  /* no-op */
}

/**
 * Reads `prefers-reduced-motion: reduce` via `useSyncExternalStore`.
 * Mirrors the helper duplicated across `<Toaster>` / `<Dialog>` / `<Reveal>`
 * (precedent at `src/dialog/dialog.tsx:19-42`). Duplicated here rather than
 * re-exported so Phase 1.6 doesn't broaden another module's public API.
 *
 * SSR / jsdom safe: returns `false` when `window.matchMedia` is unavailable
 * so the default (motion ON) applies.
 */
function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const subscribeMql = React.useCallback((onChange: () => void) => {
    const noop = (): void => {
      // No subscription possible without window/matchMedia.
    };
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return noop;
    }
    const mql = window.matchMedia(query);
    mql.addEventListener('change', onChange);
    return () => {
      mql.removeEventListener('change', onChange);
    };
  }, []);
  const getMqlSnapshot = React.useCallback(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(query).matches;
  }, []);
  const getServerMqlSnapshot = React.useCallback(() => false, []);
  return React.useSyncExternalStore(subscribeMql, getMqlSnapshot, getServerMqlSnapshot);
}

/**
 * Headless tooltip state machine + a11y prop bundler.
 *
 * Returns `{ open, show, hide, getTriggerProps, getTooltipProps }`. The
 * trigger bundle wires hover (`onMouseEnter` / `onMouseLeave`, delayed)
 * and focus (`onFocus` / `onBlur`, immediate) onto a single trigger
 * element and threads `aria-describedby → id` from trigger to tooltip.
 *
 * # Hover + focus state machine (OR'd open)
 *
 * Two independent boolean flags (hovered, focused) track each input
 * channel. `open = hovered || focused`. Either channel can dismiss
 * independently; the tooltip stays open while either remains true. Hover
 * uses `showDelayMs` / `hideDelayMs`; focus is always immediate (a11y
 * best practice — keyboard users should not wait for a tooltip to
 * appear).
 *
 * # A18 resolution — dismissal semantics: escape-to-dismiss
 *
 * The parent roadmap (line 727) names "Tooltip" with no dismissal
 * specifics beyond the hover+focus model. Per §A18 the executor must
 * pick a stance and document the trade-off. Phase 1.6 enumerated:
 *
 *   1. **Minimal** — hover/focus only; no extra dismissal listeners.
 *      Smallest surface, but misses keyboard users who want to dismiss
 *      without re-tabbing.
 *   2. **Escape-to-dismiss** — `keydown` listener while open; Escape
 *      hides. WAI-ARIA Authoring Practices recommendation for tooltips.
 *   3. **Outside-click-to-dismiss** — `pointerdown` listener while open;
 *      outside-click hides. Tooltip-as-popover semantics; non-standard
 *      for plain tooltips (which dismiss automatically on blur/leave).
 *   4. **Combination** — all three. Extra surface area without
 *      proportional benefit; tooltips already auto-dismiss.
 *
 * **Chosen: option 2 (escape-to-dismiss).** Trade-off rationale: matches
 * WAI-ARIA Authoring Practices for keyboard users, keeps the dismissal
 * surface narrow (one keydown handler, attached on the window only while
 * open), and avoids the tooltip-as-popover conflation in option 3.
 *
 * The Escape handler is attached to `window` so it fires regardless of
 * where focus lives — the tooltip itself is typically non-focusable.
 * The listener is registered/torn-down on `[open]` so there's no global
 * listener when the tooltip is closed. Per
 * `.claude/orchestrate-roadmap/friction-notes.md` line 15, this listener
 * may interact with {@link useKeybinding} from Phase 1.2: both attach
 * keydown handlers at the window level. The tooltip's handler does NOT
 * call `event.preventDefault()` — it only invokes `hide()` — so any
 * `useKeybinding` Esc registration will still receive the event and its
 * own `preventDefault()` still fires. Consumers wanting to suppress
 * other Esc bindings while a tooltip is open should gate those
 * registrations on a `when?` predicate.
 *
 * # Reduced motion
 *
 * Respects `prefers-reduced-motion: reduce`: when active, BOTH the
 * `showDelayMs` and `hideDelayMs` are bypassed (open/close are
 * instantaneous on hover too). Rationale: the delays are
 * motion-adjacent — they exist to dampen accidental hover-flicker — and
 * a user requesting reduced motion has typically also asked for
 * reduced animation noise.
 *
 * # `aria-describedby` wiring
 *
 * `useTooltip` allocates a stable id via `React.useId()` (mirror of
 * `src/disclosure/use-disclosure.ts:40`); `getTriggerProps()` returns
 * `'aria-describedby': id` and `getTooltipProps()` returns the matching
 * `id` so screen readers correctly associate the descriptive text with
 * the trigger. Consumers may override the id via the `id?` option.
 *
 * @example
 * ```tsx
 * import { useTooltip, Tooltip } from 'shell-system';
 *
 * function HelpButton() {
 *   const { getTriggerProps, getTooltipProps } = useTooltip({ placement: 'top' });
 *   return (
 *     <>
 *       <button {...getTriggerProps()}>Help</button>
 *       <Tooltip {...getTooltipProps()}>This explains the thing.</Tooltip>
 *     </>
 *   );
 * }
 * ```
 *
 * @public
 */
export function useTooltip(options: UseTooltipOptions = {}): UseTooltipResult {
  const {
    id,
    placement = 'top',
    showDelayMs = DEFAULT_SHOW_DELAY_MS,
    hideDelayMs = DEFAULT_HIDE_DELAY_MS,
  } = options;

  // SSR-stable id — same precedent as useDisclosure/useDialog.
  const generatedId = React.useId();
  const resolvedId = id ?? generatedId;

  const reducedMotion = useReducedMotion();

  // Two independent input channels OR'd into `open` per the spec
  // (hover-AND-focus OR). Tracked as state so re-renders flow when
  // either flag flips; refs mirror the latest values so the hover/focus
  // handlers don't carry stale closures.
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const open = hovered || focused;

  const hoveredRef = React.useRef(hovered);
  hoveredRef.current = hovered;
  const focusedRef = React.useRef(focused);
  focusedRef.current = focused;

  // Pending timer for delayed show/hide. Only one in flight at a time;
  // any new hover transition cancels the prior pending timer.
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearPendingTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Refs to trigger/tooltip elements for positioning. Stable callback
  // refs so they don't churn `getTriggerProps` / `getTooltipProps`
  // identity across renders.
  const anchorElRef = React.useRef<HTMLElement | null>(null);
  const tooltipElRef = React.useRef<HTMLElement | null>(null);

  // Computed style for the outlet — position:fixed + computed top/left.
  // Starts at `null` so the first paint sits at (0, 0) before the
  // first measurement lands (one tick later via scheduleMeasure).
  const [coords, setCoords] = React.useState<{ top: number; left: number } | null>(null);

  const placementRef = React.useRef<TooltipPlacement>(placement);
  placementRef.current = placement;

  // Measure helper. Reads both rects + writes coords. No-op when either
  // element is unmounted (e.g. tooltip hidden).
  const measure = React.useCallback(() => {
    const anchor = anchorElRef.current;
    const tooltip = tooltipElRef.current;
    if (!anchor || !tooltip) return;
    const next = computePosition(anchor, tooltip, placementRef.current, TOOLTIP_OFFSET_PX);
    setCoords({ top: next.top, left: next.left });
  }, []);

  // Defer the measure to the next animation frame so it lands after the
  // browser has laid out the just-shown tooltip. Falls back to a
  // microtask in jsdom (no rAF).
  const scheduleMeasure = React.useCallback(() => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => {
        measure();
      });
    } else {
      queueMicrotask(measure);
    }
  }, [measure]);

  const setAnchorRef: React.RefCallback<HTMLElement> = React.useCallback((el) => {
    anchorElRef.current = el;
  }, []);
  const setTooltipRef: React.RefCallback<HTMLElement> = React.useCallback(
    (el) => {
      tooltipElRef.current = el;
      // Trigger a measure on mount of the tooltip so `<Tooltip>` repositions
      // as soon as it can be measured.
      if (el !== null) scheduleMeasure();
    },
    [scheduleMeasure],
  );

  // Re-measure on resize / scroll while open. Capture-phase listeners
  // catch ancestor scroll containers too (e.g. a scrollable panel).
  React.useEffect(() => {
    if (!open) return;
    measure();
    if (typeof window === 'undefined') return;
    const onResize = (): void => {
      measure();
    };
    const onScroll = (): void => {
      measure();
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [open, measure]);

  // Escape-to-dismiss listener. Only attached while open so the global
  // surface is empty when there's no tooltip visible. Initialized with
  // a tagged-noop so the first render before `hide` is wired still has
  // a safe call target.
  const noopHide = React.useRef(noop).current;
  const hideRef = React.useRef<() => void>(noopHide);
  React.useEffect(() => {
    if (!open) return;
    if (typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        hideRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Imperative writers — flip BOTH flags to force the OR'd open value.
  const show = React.useCallback(() => {
    clearPendingTimer();
    setHovered(true);
    setFocused(true);
  }, [clearPendingTimer]);

  const hide = React.useCallback(() => {
    clearPendingTimer();
    setHovered(false);
    setFocused(false);
  }, [clearPendingTimer]);
  hideRef.current = hide;

  // Hover/focus handlers. Pulled into refs so getTriggerProps's bundle
  // identity is bounded to changes in resolvedId / open.
  const reducedMotionRef = React.useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const showDelayMsRef = React.useRef(showDelayMs);
  showDelayMsRef.current = showDelayMs;
  const hideDelayMsRef = React.useRef(hideDelayMs);
  hideDelayMsRef.current = hideDelayMs;

  const onMouseEnter = React.useCallback(() => {
    clearPendingTimer();
    if (reducedMotionRef.current || showDelayMsRef.current <= 0) {
      setHovered(true);
      return;
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setHovered(true);
    }, showDelayMsRef.current);
  }, [clearPendingTimer]);

  const onMouseLeave = React.useCallback(() => {
    clearPendingTimer();
    if (reducedMotionRef.current || hideDelayMsRef.current <= 0) {
      setHovered(false);
      return;
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setHovered(false);
    }, hideDelayMsRef.current);
  }, [clearPendingTimer]);

  // Focus / blur are immediate — no delay either way. Per WAI-ARIA APG:
  // keyboard users tabbing through a UI should not wait for tooltip
  // appearance.
  const onFocus = React.useCallback(() => {
    clearPendingTimer();
    setFocused(true);
  }, [clearPendingTimer]);
  const onBlur = React.useCallback(() => {
    clearPendingTimer();
    setFocused(false);
  }, [clearPendingTimer]);

  // Tear down the pending timer if the component using the hook
  // unmounts. Symmetric with the mount-time setTimeout so the
  // StrictMode double-mount → unmount → remount cycle leaves no
  // dangling timers.
  React.useEffect(
    () => () => {
      clearPendingTimer();
    },
    [clearPendingTimer],
  );

  const getTriggerProps = React.useCallback(
    (): UseTooltipTriggerProps => ({
      ref: setAnchorRef,
      'aria-describedby': resolvedId,
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
    }),
    [resolvedId, setAnchorRef, onMouseEnter, onMouseLeave, onFocus, onBlur],
  );

  const getTooltipProps = React.useCallback(
    (): UseTooltipProps => ({
      ref: setTooltipRef,
      id: resolvedId,
      role: 'tooltip',
      hidden: !open,
      style: {
        position: 'fixed',
        top: coords?.top ?? 0,
        left: coords?.left ?? 0,
      },
    }),
    [resolvedId, setTooltipRef, open, coords],
  );

  return {
    open,
    show,
    hide,
    getTriggerProps,
    getTooltipProps,
  };
}

// Re-export so tests can pin the resolved-placement shape directly.
export type { ResolvedTooltipPlacement };
