import * as React from 'react';

import { installFocusTrap, getFocusables } from './focus-trap';
import { applyInertToSiblings } from './inert-outside-content';
import type { DialogProps } from './types';

/**
 * Reads `prefers-reduced-motion: reduce` via `useSyncExternalStore`.
 * Lifted from `src/toast/toaster.tsx:32-55` (precedent established for
 * Phase 1.4) which itself lifted from `src/disclosure/reveal.tsx:69-96`.
 * Duplicated here rather than re-exported because neither origin module
 * exposes it as a public hook and Phase 1.5 should not broaden either
 * module's public API as a side effect.
 *
 * SSR / jsdom safe: returns `false` when `window.matchMedia` is unavailable
 * so the default (motion ON) applies; tests that need motion-disabled
 * behaviour install a matchMedia stub before render.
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
 * `<Dialog>` — modal-dialog outlet.
 *
 * Renders a backdrop + a `role='dialog'` / `aria-modal='true'` container.
 * Spread the bundle returned by {@link useDialog}'s `getDialogProps()` onto
 * the component and pass `getBackdropProps()` via the `backdropProps` prop:
 *
 * ```tsx
 * const { getDialogProps, getBackdropProps, open } = useDialog();
 * return open ? (
 *   <Dialog {...getDialogProps()} backdropProps={getBackdropProps()}>
 *     <h2>Title</h2>
 *   </Dialog>
 * ) : null;
 * ```
 *
 * # A18 resolution — outside-content inertness strategy
 *
 * See {@link applyInertToSiblings} JSDoc — Phase 1.5 chose option 3
 * (hybrid: `inert` attribute when supported, `aria-hidden` fallback for
 * older runtimes). Same value documented on `useDialog`.
 *
 * # Focus management
 *
 * On open:
 *   1. First-focus into the first descendant focusable
 *      ({@link getFocusables}); if none, focus the container itself
 *      (`tabIndex={-1}`).
 *   2. Install the keyboard focus-trap ({@link installFocusTrap}) — Tab
 *      cycles within the dialog, Shift+Tab cycles backwards.
 *   3. Apply outside-content inertness to siblings of the dialog
 *      ({@link applyInertToSiblings}) — `inert` blocks BOTH focus and
 *      interaction at the platform level, defending in depth alongside
 *      the hand-rolled trap.
 *
 * On close (cleanup):
 *   - Restore focus (handled by `useDialog`'s `restoreFocusRef` effect).
 *   - Remove the focus-trap keydown listener (dispose returned by
 *     `installFocusTrap`).
 *   - Restore sibling inertness (dispose returned by `applyInertToSiblings`).
 *
 * StrictMode safety: every install/dispose pair is symmetric, so
 * mount → unmount → remount under StrictMode leaves listener-count and
 * inert-state at exactly the steady-state expected for the visible state.
 * The `restoreFocusRef` write inside `useDialog` is `null`-guarded so the
 * second mount can't overwrite the legit snapshot.
 *
 * # `style` precedence (A17)
 *
 * Consumer keys win on collision; component-managed keys provide defaults
 * that any consumer prop can override. Component-managed dialog-container
 * keys: `position`, `top`, `left`, `transform`, `transitionDuration`,
 * `transitionTimingFunction`. Component-managed backdrop keys: `position`,
 * `top`, `left`, `right`, `bottom`, `z-index`, `background`,
 * `transitionDuration`, `transitionTimingFunction`. When
 * `prefers-reduced-motion: reduce` is active, the transition keys are
 * omitted entirely (consumer keys still flow through).
 *
 * @public
 */
export function Dialog({
  id,
  role,
  'aria-modal': ariaModal,
  tabIndex,
  ref,
  onKeyDown,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  backdropProps,
  children,
  className,
  backdropClassName,
  style,
  backdropStyle,
}: DialogProps): React.ReactElement {
  const reducedMotion = useReducedMotion();

  // Focus-trap + inertness lifecycle. ONE useEffect — install on mount,
  // dispose on unmount. `<Dialog>` is only rendered when the dialog is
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

  // Compose A17-aware styles. Component-managed transition keys come FIRST
  // so consumer `style` keys win on conflict. With reduced motion active
  // the transition keys are omitted entirely.
  const containerTransitionStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-fast)',
        transitionTimingFunction: 'var(--shell-ease)',
      };
  const containerStyle: React.CSSProperties = { ...containerTransitionStyle, ...style };
  const backdropTransitionStyle: React.CSSProperties = reducedMotion
    ? {}
    : {
        transitionDuration: 'var(--shell-dur-fast)',
        transitionTimingFunction: 'var(--shell-ease)',
      };
  const backdropMergedStyle: React.CSSProperties = {
    ...backdropTransitionStyle,
    ...backdropStyle,
  };

  const containerClass = className ? `shell-dialog ${className}` : 'shell-dialog';
  const backdropClass = backdropClassName
    ? `shell-dialog-backdrop ${backdropClassName}`
    : 'shell-dialog-backdrop';

  return (
    <>
      <div
        className={backdropClass}
        data-testid="shell-dialog-backdrop"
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
        className={containerClass}
        data-testid="shell-dialog"
        style={containerStyle}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
    </>
  );
}
