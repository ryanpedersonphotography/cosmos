import type * as React from 'react';

/**
 * Options for {@link useDialog}.
 *
 * Composes {@link UseDisclosureOptions} (`open`/`defaultOpen`/`onOpenChange`/
 * `id` pass through unchanged) and adds dialog-specific dismissal toggles.
 * The controlled/uncontrolled triple semantics — `open` wins when supplied,
 * otherwise internal state initialized from `defaultOpen` is used,
 * `onOpenChange` fires in both modes — are inherited verbatim from
 * `useDisclosure` (see `src/disclosure/types.ts:14`).
 *
 * @public
 */
export interface UseDialogOptions {
  /**
   * Stable identifier used to wire `aria-controls` (on the trigger) to `id`
   * (on the dialog container). Falls back to `React.useId()` when omitted.
   * Passed through to {@link useDisclosure}.
   */
  id?: string;
  /**
   * Controlled open state. When provided, `useDialog` does NOT update its
   * internal disclosure state; the consumer is the source of truth and is
   * expected to react to `onOpenChange` by re-rendering with the next
   * `open` value. Pass-through to {@link useDisclosure}.
   */
  open?: boolean;
  /**
   * Uncontrolled initial open state. Ignored when `open` is provided.
   * Defaults to `false`. Pass-through to {@link useDisclosure}.
   */
  defaultOpen?: boolean;
  /**
   * Fires on every call to `show` / `hide` / `toggle` (and on backdrop /
   * Escape dismissal) in both controlled and uncontrolled modes. Receives
   * the next `open` value. Pass-through to {@link useDisclosure}.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * When true (default), pressing `Escape` while the dialog has focus calls
   * `hide()`. Set to `false` to suppress — useful when the consumer wants to
   * gate dismissal behind their own confirmation step (e.g. an unsaved-changes
   * guard). Escape is bound on the dialog container (not on `window`), so it
   * does NOT collide with {@link useKeybinding} global registrations from
   * Phase 1.2.
   */
  closeOnEscape?: boolean;
  /**
   * When true (default), clicking the backdrop (the dimmed area outside the
   * dialog content) calls `hide()`. Set to `false` for "must answer" modals
   * (confirm-destroy, license-acceptance) where the user must explicitly
   * pick a button. Per dialog convention — not in the parent roadmap, but
   * load-bearing for consumer ergonomics.
   */
  closeOnBackdropClick?: boolean;
}

/**
 * Trigger props returned by {@link UseDialogResult.getTriggerProps}.
 *
 * Identical shape to {@link UseDisclosureTriggerProps} — `useDialog`
 * delegates the trigger contract entirely to `useDisclosure`.
 *
 * @public
 */
export interface UseDialogTriggerProps {
  type: 'button';
  'aria-expanded': boolean;
  'aria-controls': string;
  onClick: (event: React.MouseEvent<HTMLElement>) => void;
}

/**
 * Dialog-container props returned by {@link UseDialogResult.getDialogProps}.
 *
 * Spreads onto the dialog container element. Adds `role='dialog'` +
 * `aria-modal='true'` on top of the disclosure content shape, plus the
 * container `ref` for the focus-trap / inertness machinery and a fallback
 * `tabIndex={-1}` so the container can take focus when no descendant is
 * focusable.
 *
 * `hidden` / `aria-hidden` from `useDisclosure` are intentionally OMITTED:
 * `<Dialog>` only renders the container when `open`, so a `hidden` attribute
 * would be redundant and would fight any consumer animation that wants to
 * keep the node mounted during exit.
 *
 * @public
 */
export interface UseDialogProps {
  id: string;
  role: 'dialog';
  'aria-modal': true;
  tabIndex: -1;
  ref: React.RefObject<HTMLDivElement | null>;
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}

/**
 * Backdrop props returned by {@link UseDialogResult.getBackdropProps}.
 *
 * Spreads onto the backdrop element (the dimmed area behind the dialog).
 * `onClick` calls `hide()` when `closeOnBackdropClick` is true.
 *
 * @public
 */
export interface UseDialogBackdropProps {
  onClick: (event: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Return shape of {@link useDialog}.
 *
 * Inherits `open` / `show` / `hide` / `toggle` from {@link useDisclosure}
 * and adds dialog-specific outputs: the dialog-container prop bundler,
 * backdrop prop bundler, container ref (for focus-trap + inertness), and
 * the restore-focus ref (captured snapshot of `document.activeElement` at
 * open time, restored to on close).
 *
 * @public
 */
export interface UseDialogResult {
  /** Current open state — reflects the controlled prop when controlled. */
  open: boolean;
  /** Set open to `true`. Fires `onOpenChange(true)`. */
  show: () => void;
  /** Set open to `false`. Fires `onOpenChange(false)`. */
  hide: () => void;
  /** Toggle open. Fires `onOpenChange(!current)`. */
  toggle: () => void;
  /**
   * Returns props to spread onto the trigger element. Delegates to
   * `useDisclosure.getTriggerProps` — see {@link UseDialogTriggerProps}.
   */
  getTriggerProps: () => UseDialogTriggerProps;
  /**
   * Returns props to spread onto the dialog container — see
   * {@link UseDialogProps}.
   */
  getDialogProps: () => UseDialogProps;
  /**
   * Returns props to spread onto the backdrop element — see
   * {@link UseDialogBackdropProps}.
   */
  getBackdropProps: () => UseDialogBackdropProps;
  /**
   * Ref to the dialog container element. The hook attaches it via the props
   * bundler; consumers may also read it for measurements or imperative
   * focus management.
   */
  dialogRef: React.RefObject<HTMLDivElement | null>;
  /**
   * Ref holding the element that had focus immediately before the dialog
   * opened. Restored automatically on close. StrictMode-safe: the ref is
   * only written when it is currently null (the second StrictMode mount
   * will NOT overwrite the snapshot captured on the first mount).
   */
  restoreFocusRef: React.RefObject<HTMLElement | null>;
}

/**
 * Props for `<Dialog>` — the single styled outlet that renders the backdrop +
 * dialog container with `role='dialog'` + `aria-modal='true'`.
 *
 * Spread the bundle returned by {@link UseDialogResult.getDialogProps} onto
 * `<Dialog>` (e.g. `<Dialog {...getDialogProps()}>`) — the component reads
 * the dialog-only keys it needs and forwards the rest unchanged.
 *
 * @public
 */
export interface DialogProps {
  /** Dialog container id — wired to the trigger's `aria-controls`. Required. */
  id: string;
  /** ARIA role — must be `'dialog'`. */
  role: 'dialog';
  /** ARIA modal flag — must be `true` (Dialog is modal-only in this primitive). */
  'aria-modal': true;
  /** Container tabIndex — must be `-1` (allows focus fallback when no descendant is focusable). */
  tabIndex: -1;
  /** Container ref — captured by {@link useDialog}. */
  ref: React.RefObject<HTMLDivElement | null>;
  /** Keydown handler — installed by {@link useDialog} for Escape-to-close. */
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  /** Optional accessible label for the dialog container. */
  'aria-label'?: string;
  /** Optional id of the element labelling the dialog container. */
  'aria-labelledby'?: string;
  /** Optional id of the element describing the dialog container. */
  'aria-describedby'?: string;
  /**
   * Backdrop-element prop bundle. Spread onto the rendered backdrop element
   * to wire the dismiss-on-click handler. Returned by
   * {@link UseDialogResult.getBackdropProps}.
   */
  backdropProps?: UseDialogBackdropProps;
  /** Dialog content. */
  children?: React.ReactNode;
  /**
   * Optional className applied to the dialog container element. The
   * container's stable hook class is `shell-dialog`; the consumer's
   * className is appended after it.
   */
  className?: string;
  /**
   * Optional className applied to the backdrop element. The backdrop's
   * stable hook class is `shell-dialog-backdrop`.
   */
  backdropClassName?: string;
  /**
   * Additional inline styles merged onto the dialog container.
   *
   * **A17 style-precedence (load-bearing):** consumer keys win on collision;
   * component-managed keys provide defaults that any consumer prop can
   * override. The component-managed keys are `position`, `top`, `left`,
   * `transform`, `transitionDuration`, and `transitionTimingFunction`.
   * When `prefers-reduced-motion: reduce` is active, the transition keys
   * are omitted entirely (consumer keys still flow through).
   */
  style?: React.CSSProperties;
  /**
   * Additional inline styles merged onto the backdrop element. Same A17
   * precedence rules apply — consumer keys win on collision; component-
   * managed `position`, `top`, `left`, `right`, `bottom`, `z-index`,
   * `background`, `transitionDuration`, `transitionTimingFunction` provide
   * defaults that any consumer prop can override.
   */
  backdropStyle?: React.CSSProperties;
}
