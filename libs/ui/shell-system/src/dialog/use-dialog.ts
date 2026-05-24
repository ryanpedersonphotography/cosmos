import * as React from 'react';

import { useDisclosure } from '../disclosure';
import type {
  UseDialogBackdropProps,
  UseDialogOptions,
  UseDialogProps,
  UseDialogResult,
  UseDialogTriggerProps,
} from './types';

/**
 * Headless modal-dialog state machine + a11y prop bundler.
 *
 * Composes {@link useDisclosure} (`open`/`defaultOpen`/`onOpenChange`/`id`
 * pass through unchanged) and adds dialog-specific outputs:
 *   - `getDialogProps()` — `role='dialog'` + `aria-modal='true'` +
 *     `tabIndex={-1}` (focus fallback when no descendant is focusable) +
 *     the container ref the `<Dialog>` outlet wires its focus-trap /
 *     inertness machinery against.
 *   - `getBackdropProps()` — `onClick` calls `hide()` unless
 *     `closeOnBackdropClick === false`.
 *   - `dialogRef` — the container ref, also returned standalone for
 *     consumers who want imperative measurements.
 *   - `restoreFocusRef` — snapshot of `document.activeElement` captured
 *     synchronously when the dialog opens; restored on close. The capture
 *     is StrictMode-safe (only writes when currently `null`, so the second
 *     mount can't overwrite the legit pre-open focus with the dialog's
 *     own first-focused element).
 *
 * # A18 resolution — outside-content inertness strategy
 *
 * See {@link applyInertToSiblings} JSDoc — Phase 1.5 chose option 3
 * (hybrid: `inert` attribute when supported, `aria-hidden` fallback for
 * older runtimes). Documented here AND on `<Dialog>` per spec §A18.
 *
 * # Escape and backdrop dismissal
 *
 * `Escape` is bound on the dialog container (NOT on `window`) — this
 * avoids fighting `useKeybinding` from Phase 1.2, which attaches its
 * own keydown listener at the window level. Per friction-notes line 15:
 * `useKeybinding` calls `event.preventDefault()` unconditionally on match;
 * if Escape were a `useKeybinding` registration the dialog's local handler
 * would still run (DOM bubbles), but cleanly scoping Escape to the
 * container keeps the two systems orthogonal. `closeOnEscape={false}`
 * suppresses the binding entirely.
 *
 * Backdrop click is wired through `getBackdropProps()`; `closeOnBackdropClick
 * ={false}` disables it. Convention, not in the parent roadmap — documented
 * here so the next phase doesn't add a friction-note.
 *
 * @example
 * ```tsx
 * function ConfirmDelete() {
 *   const { getTriggerProps, getDialogProps, getBackdropProps, open, hide } =
 *     useDialog();
 *   return (
 *     <>
 *       <button {...getTriggerProps()}>Delete</button>
 *       {open ? (
 *         <Dialog {...getDialogProps()} backdropProps={getBackdropProps()}>
 *           <h2>Delete this thing?</h2>
 *           <button onClick={hide}>Cancel</button>
 *           <button onClick={() => { doDelete(); hide(); }}>Delete</button>
 *         </Dialog>
 *       ) : null}
 *     </>
 *   );
 * }
 * ```
 *
 * @public
 */
export function useDialog(options: UseDialogOptions = {}): UseDialogResult {
  const {
    id,
    open: controlledOpen,
    defaultOpen,
    onOpenChange,
    closeOnEscape = true,
    closeOnBackdropClick = true,
  } = options;

  // Container ref for the focus-trap / inertness machinery in `<Dialog>`.
  // Also returned standalone so consumers can take measurements.
  const dialogRef = React.useRef<HTMLDivElement | null>(null);

  // Snapshot of document.activeElement captured AT OPEN time. The capture
  // happens synchronously in the `show`/`toggle` writers BEFORE the React
  // commit that mounts `<Dialog>` — by the time any effect runs, `<Dialog>`'s
  // first-focus has already moved DOM focus to the dialog's first
  // focusable. Capturing in the writer beats the child effect ordering.
  //
  // StrictMode-safe per react-19-strict-mode-focus-restore probe
  // (precedent: tests/use-active-view.test.tsx:233 double-mount pattern):
  // we only write the ref when it is currently null, so a StrictMode
  // double-render of the parent cannot clobber the pre-open focus
  // snapshot.
  const restoreFocusRef = React.useRef<HTMLElement | null>(null);

  // We need to capture the pre-open active element BEFORE useDisclosure
  // calls onOpenChange/setState, so wrap the disclosure's onOpenChange.
  const onOpenChangeRef = React.useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const captureRestoreTargetIfOpening = React.useCallback((next: boolean) => {
    if (
      next &&
      restoreFocusRef.current === null &&
      typeof document !== 'undefined'
    ) {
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

  // Refs so writer identity is stable across renders (mirrors the pattern
  // in `src/disclosure/use-disclosure.ts:55-60`).
  const hideRef = React.useRef(hide);
  hideRef.current = hide;
  const closeOnEscapeRef = React.useRef(closeOnEscape);
  closeOnEscapeRef.current = closeOnEscape;
  const closeOnBackdropClickRef = React.useRef(closeOnBackdropClick);
  closeOnBackdropClickRef.current = closeOnBackdropClick;

  // Restore focus on close. Uses an effect on `open` so the cleanup of
  // `<Dialog>`'s mount effects (which un-inert siblings and dispose the
  // focus-trap listener) commits before we focus the captured target.
  React.useEffect(() => {
    if (open) return;
    const target = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (
      target &&
      typeof document !== 'undefined' &&
      document.contains(target)
    ) {
      // Defer to a microtask so `<Dialog>`'s unmount cleanup (which clears
      // the `inert` attribute on sibling elements including the trigger)
      // commits before the focus call. In React 19 the cleanup of an
      // unmounting child can be interleaved with a parent's `useEffect`,
      // and a `target.focus()` call against a still-inert element is a
      // silent no-op.
      queueMicrotask(() => {
        if (document.contains(target)) {
          target.focus();
        }
      });
    }
  }, [open]);

  // Stable keydown handler for Escape. Bound on the dialog container by
  // `<Dialog>` via getDialogProps().onKeyDown — NOT on window, per the
  // useKeybinding-isolation rationale documented above.
  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Escape') return;
      if (!closeOnEscapeRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      hideRef.current();
    },
    [],
  );

  // Stable backdrop click handler.
  const handleBackdropClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!closeOnBackdropClickRef.current) return;
      // Only react when the click landed on the backdrop itself, not on a
      // bubbled child. Backdrop elements are siblings of the dialog
      // container in `<Dialog>`, so a bubbled click from the dialog content
      // never reaches the backdrop's onClick anyway — but the currentTarget
      // === target check is cheap defensive insurance for consumer-supplied
      // backdrop layouts.
      if (event.target !== event.currentTarget) return;
      hideRef.current();
    },
    [],
  );

  const triggerProps = disclosure.getTriggerProps();
  const contentProps = disclosure.getContentProps();

  const getTriggerProps = React.useCallback(
    (): UseDialogTriggerProps => triggerProps,
    [triggerProps],
  );

  const getDialogProps = React.useCallback(
    (): UseDialogProps => ({
      id: contentProps.id,
      role: 'dialog',
      'aria-modal': true,
      tabIndex: -1,
      ref: dialogRef,
      onKeyDown: handleKeyDown,
    }),
    [contentProps.id, handleKeyDown],
  );

  const getBackdropProps = React.useCallback(
    (): UseDialogBackdropProps => ({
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
    getDialogProps,
    getBackdropProps,
    dialogRef,
    restoreFocusRef,
  };
}
