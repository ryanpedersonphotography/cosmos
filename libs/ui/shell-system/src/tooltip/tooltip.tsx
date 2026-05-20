import * as React from 'react';

import type { TooltipProps } from './types';

/**
 * Reads `prefers-reduced-motion: reduce` via `useSyncExternalStore`.
 * Duplicated from `src/dialog/dialog.tsx:19-42` and `src/toast/toaster.tsx:32-55`
 * — neither origin module exposes it as a public hook and Phase 1.6 must not
 * broaden either's public API as a side effect.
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
 * `<Tooltip>` — tooltip outlet.
 *
 * Renders a `role='tooltip'` container with `position: fixed` + computed
 * `top` / `left` (from {@link useTooltip}). Returns `null` when `hidden`
 * (i.e. the tooltip is closed) so the positioner doesn't run while closed.
 * Spread the bundle returned by {@link useTooltip}'s `getTooltipProps()`:
 *
 * ```tsx
 * const { getTooltipProps, getTriggerProps } = useTooltip();
 * return (
 *   <>
 *     <button {...getTriggerProps()}>Help</button>
 *     <Tooltip {...getTooltipProps()}>This explains the thing.</Tooltip>
 *   </>
 * );
 * ```
 *
 * # `style` precedence (A17)
 *
 * Consumer keys win on collision; component-managed keys provide defaults
 * that any consumer prop can override. Component-managed tooltip keys:
 * `position`, `top`, `left`, `transitionDuration`, `transitionTimingFunction`,
 * `transform`, `opacity`. `top` and `left` are the most consumer-overridden
 * surface (they ARE the positioning result), so the A17 test pins them
 * specifically. When `prefers-reduced-motion: reduce` is active the
 * transition keys are omitted entirely (consumer keys still flow through).
 *
 * @public
 */
export function Tooltip({
  id,
  role,
  hidden,
  ref,
  children,
  className,
  style,
}: TooltipProps): React.ReactElement | null {
  const reducedMotion = useReducedMotion();

  if (hidden) return null;

  const transitionStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-fast)',
        transitionTimingFunction: 'var(--shell-ease)',
      };

  // Component-managed style comes FIRST, consumer `style` last so consumer
  // keys win on collision per A17. The hook supplies `position: fixed` +
  // `top` / `left` via `style`; we spread it BEFORE the consumer style so
  // that consumer top/left overrides land in the merged result.
  const mergedStyle: React.CSSProperties = {
    ...transitionStyle,
    ...style,
  };

  const containerClass = className ? `shell-tooltip ${className}` : 'shell-tooltip';

  return (
    <div
      ref={ref}
      id={id}
      role={role}
      className={containerClass}
      data-testid="shell-tooltip"
      style={mergedStyle}
    >
      {children}
    </div>
  );
}
