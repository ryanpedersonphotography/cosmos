import * as React from 'react';

import { useDisclosure } from '../disclosure/use-disclosure';
import type {
  UseSheetBackdropProps,
  UseSheetOptions,
  UseSheetProps,
  UseSheetResult,
  UseSheetTriggerProps,
} from './types';

/**
 * Headless edge-anchored sheet state machine + a11y prop bundler.
 *
 * Composes {@link useDisclosure} (`open` / `defaultOpen` / `onOpenChange`
 * / `id` pass through unchanged) and adds sheet-specific outputs:
 *   - `getSheetProps()` — `role='dialog'` + `aria-modal='true'` +
 *     `tabIndex={-1}` (focus fallback when no descendant is focusable) +
 *     the container ref the `<Sheet>` outlet wires its focus-trap /
 *     inertness machinery against + the keydown handler for Escape.
 *   - `getBackdropProps()` — `onClick` calls `hide()` unless
 *     `closeOnBackdropClick === false`.
 *   - `sheetRef` — the container ref, also returned standalone for
 *     consumers who want imperative measurements.
 *   - `restoreFocusRef` — snapshot of `document.activeElement` captured
 *     synchronously when the sheet opens; restored on close.
 *     StrictMode-safe (only writes when currently `null`).
 *
 * Mirrors `useDialog` — the hook itself is placement-agnostic. The
 * styled outlet (`<Sheet>`) renders the edge anchor via a
 * `data-placement` attribute the stylesheet selects on.
 *
 * # Escape and backdrop dismissal
 *
 * Escape is bound on the sheet container (NOT on `window`) — avoids
 * fighting `useKeybinding`'s window-level listener. Backdrop click is
 * wired through `getBackdropProps()`; `closeOnBackdropClick={false}`
 * disables it.
 *
 * @example
 * ```tsx
 * function ConfigureDrawer() {
 *   const { getTriggerProps, getSheetProps, getBackdropProps, open, hide } =
 *     useSheet();
 *   return (
 *     <>
 *       <button {...getTriggerProps()}>Configure</button>
 *       {open ? (
 *         <Sheet {...getSheetProps()} placement="right" backdropProps={getBackdropProps()}>
 *           <h2>Configure</h2>
 *           <button onClick={hide}>Close</button>
 *         </Sheet>
 *       ) : null}
 *     </>
 *   );
 * }
 * ```
 *
 * @public
 */
export function useSheet(options: UseSheetOptions = {}): UseSheetResult {
  const {
    id,
    open: controlledOpen,
    defaultOpen,
    onOpenChange,
    closeOnEscape = true,
    closeOnBackdropClick = true,
  } = options;

  const sheetRef = React.useRef<HTMLDivElement | null>(null);

  // Snapshot of document.activeElement captured AT OPEN time. The
  // capture happens synchronously in the `show` / `toggle` writers
  // BEFORE the React commit that mounts `<Sheet>`. StrictMode-safe:
  // only write when currently null so the second mount can't clobber
  // the legit pre-open snapshot.
  const restoreFocusRef = React.useRef<HTMLElement | null>(null);

  const onOpenChangeRef = React.useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const captureRestoreTargetIfOpening = React.useCallback((next: boolean) => {
    if (next && restoreFocusRef.current === null && typeof document !== 'undefined') {
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        restoreFocusRef.current = active;
      }
    }
    onOpenChangeRef.current?.(next);
  }, []);

  const disclosure = useDisclosure({
    id,
    open: controlledOpen,
    defaultOpen,
    onOpenChange: captureRestoreTargetIfOpening,
  });
  const { open, show, hide, toggle } = disclosure;

  const hideRef = React.useRef(hide);
  hideRef.current = hide;
  const closeOnEscapeRef = React.useRef(closeOnEscape);
  closeOnEscapeRef.current = closeOnEscape;
  const closeOnBackdropClickRef = React.useRef(closeOnBackdropClick);
  closeOnBackdropClickRef.current = closeOnBackdropClick;

  // Restore focus on close. Microtask defer so `<Sheet>`'s unmount
  // cleanup (which clears the `inert` attribute on sibling elements
  // including the trigger) commits before the focus call. A
  // `target.focus()` against a still-inert element is a silent no-op.
  React.useEffect(() => {
    if (open) return;
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (target && typeof document !== 'undefined' && document.contains(target)) {
      queueMicrotask(() => {
        if (document.contains(target)) {
          target.focus();
        }
      });
    }
  }, [open]);

  // Stable keydown handler for Escape. Bound on the sheet container by
  // `<Sheet>` via getSheetProps().onKeyDown — NOT on window.
  const handleKeyDown = React.useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    if (!closeOnEscapeRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    hideRef.current();
  }, []);

  // Stable backdrop click handler. The currentTarget === target check
  // is defensive insurance for consumer-supplied backdrop layouts.
  const handleBackdropClick = React.useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!closeOnBackdropClickRef.current) return;
    if (event.target !== event.currentTarget) return;
    hideRef.current();
  }, []);

  const triggerProps = disclosure.getTriggerProps();
  const contentProps = disclosure.getContentProps();

  const getTriggerProps = React.useCallback(
    (): UseSheetTriggerProps => triggerProps,
    [triggerProps],
  );

  const getSheetProps = React.useCallback(
    (): UseSheetProps => ({
      id: contentProps.id,
      role: 'dialog',
      'aria-modal': true,
      tabIndex: -1,
      ref: sheetRef,
      onKeyDown: handleKeyDown,
    }),
    [contentProps.id, handleKeyDown],
  );

  const getBackdropProps = React.useCallback(
    (): UseSheetBackdropProps => ({
      onClick: handleBackdropClick,
    }),
    [handleBackdropClick],
  );

  return {
    open,
    show,
    hide,
    toggle,
    getTriggerProps,
    getSheetProps,
    getBackdropProps,
    sheetRef,
    restoreFocusRef,
  };
}
