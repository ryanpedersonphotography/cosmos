import * as React from 'react';

import { installFocusTrap, getFocusables } from './focus-trap';
import { applyInertToSiblings } from './inert-outside-content';
import type { SheetProps } from './types';

/**
 * Reads `prefers-reduced-motion: reduce` via `useSyncExternalStore`.
 *
 * Duplicated from `src/dialog/dialog.tsx` (which itself duplicates the
 * pattern from `src/disclosure/reveal.tsx` and `src/toast/toaster.tsx`)
 * rather than re-exported because none of those modules expose it as a
 * public hook. A future internal-utilities pass could lift this to
 * `src/internal/use-reduced-motion.ts` and consolidate.
 *
 * SSR / jsdom safe: returns `false` when `window.matchMedia` is
 * unavailable so the default (motion ON) applies.
 */
function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const subscribeMql = React.useCallback((onChange: () => void) => {
    const noop = (): void => {
      // No subscription possible when window or matchMedia is unavailable.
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
 * `<Sheet>` — edge-anchored slide-out outlet.
 *
 * Renders a backdrop + a `role='dialog'` / `aria-modal='true'` container
 * anchored to one of the four viewport edges (`placement='right' |
 * 'left' | 'top' | 'bottom'`). Spread the bundle returned by
 * {@link useSheet}'s `getSheetProps()` onto the component and pass
 * `getBackdropProps()` via the `backdropProps` prop:
 *
 * ```tsx
 * const { getSheetProps, getBackdropProps, open } = useSheet();
 * return open ? (
 *   <Sheet {...getSheetProps()} placement="right" backdropProps={getBackdropProps()}>
 *     <h2>Configure</h2>
 *   </Sheet>
 * ) : null;
 * ```
 *
 * # Focus management
 *
 * On open:
 *   1. First-focus into the first descendant focusable
 *      ({@link getFocusables}); if none, focus the container itself
 *      (`tabIndex={-1}`).
 *   2. Install the keyboard focus-trap ({@link installFocusTrap}) — Tab
 *      cycles within the sheet, Shift+Tab cycles backwards.
 *   3. Apply outside-content inertness to siblings of the sheet
 *      ({@link applyInertToSiblings}) — `inert` blocks BOTH focus and
 *      interaction at the platform level, defending in depth alongside
 *      the hand-rolled trap.
 *
 * On close (cleanup):
 *   - Restore focus (handled by `useSheet`'s `restoreFocusRef` effect).
 *   - Remove the focus-trap keydown listener.
 *   - Restore sibling inertness.
 *
 * StrictMode safety: every install/dispose pair is symmetric, so
 * mount → unmount → remount under StrictMode leaves listener-count and
 * inert-state at exactly the steady-state expected for the visible
 * state.
 *
 * # `style` precedence
 *
 * Consumer keys win on collision; component-managed keys provide
 * defaults that any consumer prop can override. The component-managed
 * keys are `transitionDuration` and `transitionTimingFunction`. When
 * `prefers-reduced-motion: reduce` is active, the transition keys are
 * omitted entirely (consumer keys still flow through). Positioning
 * (top / right / bottom / left / transform) is owned by the
 * stylesheet via `data-placement` so consumers can override per-edge
 * size and shadow without re-deriving the anchor math.
 *
 * # Modal-only in v1
 *
 * Every sheet renders a backdrop and inerts outside content. A
 * non-modal mode (no backdrop, no inert, focus-trap still active) is
 * documented as a future extension — add a `modal?: boolean` prop when
 * a concrete use case surfaces.
 *
 * @public
 */
export function Sheet({
  id,
  role,
  'aria-modal': ariaModal,
  tabIndex,
  ref,
  onKeyDown,
  placement = 'right',
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  backdropProps,
  children,
  className,
  backdropClassName,
  style,
  backdropStyle,
}: SheetProps): React.ReactElement {
  const reducedMotion = useReducedMotion();

  // Focus-trap + inertness lifecycle. ONE useEffect — install on mount,
  // dispose on unmount. `<Sheet>` is only rendered when the sheet is
  // open (consumers conditionally mount it), so mount === open.
  React.useEffect(() => {
    const container = ref.current;
    if (!container) return;

    // First-focus the first focusable descendant; fall back to the
    // container itself (tabIndex={-1} allows this).
    const focusables = getFocusables(container);
    if (focusables.length > 0) {
      focusables[0]?.focus();
    } else {
      container.focus();
    }

    const disposeTrap = installFocusTrap(container);
    const disposeInert = applyInertToSiblings(container);

    return () => {
      disposeTrap();
      disposeInert();
    };
  }, [ref]);

  // Component-managed transition keys come FIRST so consumer `style`
  // keys win on conflict. With reduced motion active the transition
  // keys are omitted entirely.
  const containerTransitionStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-med)',
        transitionTimingFunction: 'var(--shell-ease)',
      };
  const containerStyle: React.CSSProperties = { ...containerTransitionStyle, ...style };
  const backdropTransitionStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-med)',
        transitionTimingFunction: 'var(--shell-ease)',
      };
  const backdropMergedStyle: React.CSSProperties = {
    ...backdropTransitionStyle,
    ...backdropStyle,
  };

  const containerClass = className ? `shell-sheet ${className}` : 'shell-sheet';
  const backdropClass = backdropClassName
    ? `shell-sheet-backdrop ${backdropClassName}`
    : 'shell-sheet-backdrop';

  return (
    <>
      <div
        className={backdropClass}
        data-testid="shell-sheet-backdrop"
        style={backdropMergedStyle}
        onClick={backdropProps?.onClick}
      />
      <div
        ref={ref}
        id={id}
        role={role}
        aria-modal={ariaModal}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        tabIndex={tabIndex}
        data-placement={placement}
        className={containerClass}
        data-testid="shell-sheet"
        style={containerStyle}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
    </>
  );
}
