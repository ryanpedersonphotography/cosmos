import type * as React from 'react';

/**
 * Edge from which the sheet slides into view.
 *
 * @public
 */
export type SheetPlacement = 'right' | 'left' | 'top' | 'bottom';

/**
 * Options for {@link useSheet}.
 *
 * Composes `useDisclosure` options (`open` / `defaultOpen` /
 * `onOpenChange` / `id` pass through unchanged) and adds sheet-specific
 * dismissal toggles. Mirrors `UseDialogOptions` — the only sheet-specific
 * concern is `placement`, which lives on `<Sheet>` not the hook (the hook
 * is placement-agnostic; the styled outlet renders the edge anchor).
 *
 * @public
 */
export interface UseSheetOptions {
  /**
   * Stable identifier wiring `aria-controls` (on the trigger) to `id` (on
   * the sheet container). Falls back to `React.useId()` when omitted.
   */
  id?: string;
  /**
   * Controlled open state. When provided, `useSheet` does NOT update its
   * internal disclosure state; the consumer is the source of truth.
   */
  open?: boolean;
  /** Uncontrolled initial open state. Ignored when `open` is provided. */
  defaultOpen?: boolean;
  /**
   * Fires on every call to `show` / `hide` / `toggle` (and on backdrop /
   * Escape dismissal) in both controlled and uncontrolled modes.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * When true (default), pressing `Escape` while the sheet has focus calls
   * `hide()`. Escape is bound on the sheet container (not on `window`), so
   * it does NOT collide with `useKeybinding` global registrations.
   */
  closeOnEscape?: boolean;
  /**
   * When true (default), clicking the backdrop calls `hide()`. Set to
   * `false` for "must answer" sheets where the user must explicitly pick
   * an action inside the sheet.
   */
  closeOnBackdropClick?: boolean;
}

/**
 * Trigger props returned by {@link UseSheetResult.getTriggerProps}.
 *
 * Identical shape to `useDisclosure`'s trigger props — `useSheet`
 * delegates the trigger contract entirely to `useDisclosure`.
 *
 * @public
 */
export interface UseSheetTriggerProps {
  type: 'button';
  'aria-expanded': boolean;
  'aria-controls': string;
  onClick: (event: React.MouseEvent<HTMLElement>) => void;
}

/**
 * Sheet-container props returned by {@link UseSheetResult.getSheetProps}.
 *
 * Spreads onto the sheet container element. Adds `role='dialog'` +
 * `aria-modal='true'` (sheet is modal-only in v1) plus the container
 * `ref` for focus-trap / inertness, a fallback `tabIndex={-1}` so the
 * container can take focus when no descendant is focusable, and the
 * keydown handler for Escape-to-close.
 *
 * `hidden` / `aria-hidden` from `useDisclosure` are intentionally OMITTED:
 * `<Sheet>` only renders when open (consumers conditionally mount it).
 *
 * @public
 */
export interface UseSheetProps {
  id: string;
  role: 'dialog';
  'aria-modal': true;
  tabIndex: -1;
  ref: React.RefObject<HTMLDivElement | null>;
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
}

/**
 * Backdrop props returned by {@link UseSheetResult.getBackdropProps}.
 *
 * Spreads onto the backdrop element behind the sheet. `onClick` calls
 * `hide()` when `closeOnBackdropClick` is true.
 *
 * @public
 */
export interface UseSheetBackdropProps {
  onClick: (event: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Return shape of {@link useSheet}.
 *
 * Inherits `open` / `show` / `hide` / `toggle` from `useDisclosure` and
 * adds sheet-specific outputs: container ref (for focus-trap +
 * inertness), restore-focus ref (snapshot of `document.activeElement` at
 * open time, restored on close), the sheet-prop bundler, the
 * backdrop-prop bundler, and the trigger-prop bundler.
 *
 * @public
 */
export interface UseSheetResult {
  /** Current open state — reflects the controlled prop when controlled. */
  open: boolean;
  /** Set open to `true`. Fires `onOpenChange(true)`. */
  show: () => void;
  /** Set open to `false`. Fires `onOpenChange(false)`. */
  hide: () => void;
  /** Toggle open. Fires `onOpenChange(!current)`. */
  toggle: () => void;
  /** Returns props to spread onto the trigger element. */
  getTriggerProps: () => UseSheetTriggerProps;
  /** Returns props to spread onto the `<Sheet>` outlet. */
  getSheetProps: () => UseSheetProps;
  /** Returns props to spread onto the backdrop element. */
  getBackdropProps: () => UseSheetBackdropProps;
  /**
   * Ref to the sheet container element. The hook attaches it via the prop
   * bundler; consumers may also read it for measurements or imperative
   * focus management.
   */
  sheetRef: React.RefObject<HTMLDivElement | null>;
  /**
   * Ref holding the element that had focus immediately before the sheet
   * opened. Restored automatically on close. StrictMode-safe: the ref is
   * only written when it is currently null.
   */
  restoreFocusRef: React.RefObject<HTMLElement | null>;
}

/**
 * Props for `<Sheet>` — the styled outlet that renders the backdrop +
 * edge-anchored sheet container with `role='dialog'` + `aria-modal='true'`.
 *
 * Spread the bundle returned by {@link UseSheetResult.getSheetProps} onto
 * `<Sheet>` (e.g. `<Sheet {...getSheetProps()}>`) — the component reads
 * the sheet-only keys it needs and forwards the rest unchanged.
 *
 * @public
 */
export interface SheetProps {
  /** Sheet container id — wired to the trigger's `aria-controls`. Required. */
  id: string;
  /** ARIA role — must be `'dialog'`. */
  role: 'dialog';
  /** ARIA modal flag — must be `true` (sheet is modal-only in v1). */
  'aria-modal': true;
  /** Container tabIndex — must be `-1` (focus fallback when no descendant is focusable). */
  tabIndex: -1;
  /** Container ref — captured by {@link useSheet}. */
  ref: React.RefObject<HTMLDivElement | null>;
  /** Keydown handler — installed by {@link useSheet} for Escape-to-close. */
  onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  /**
   * Edge from which the sheet slides into view. The styled outlet anchors
   * via a `data-placement` attribute that the stylesheet selects on.
   * Defaults to `'right'`.
   */
  placement?: SheetPlacement;
  /** Optional accessible label for the sheet container. */
  'aria-label'?: string;
  /** Optional id of the element labelling the sheet container. */
  'aria-labelledby'?: string;
  /** Optional id of the element describing the sheet container. */
  'aria-describedby'?: string;
  /**
   * Backdrop prop bundle. Spread onto the backdrop element to wire the
   * dismiss-on-click handler. Returned by
   * {@link UseSheetResult.getBackdropProps}.
   */
  backdropProps?: UseSheetBackdropProps;
  /** Sheet content. */
  children?: React.ReactNode;
  /**
   * Optional className appended to the container's stable hook class
   * (`shell-sheet`).
   */
  className?: string;
  /**
   * Optional className appended to the backdrop's stable hook class
   * (`shell-sheet-backdrop`).
   */
  backdropClassName?: string;
  /**
   * Additional inline styles merged onto the sheet container.
   *
   * **Style precedence:** consumer keys win on collision; component-managed
   * keys provide defaults that any consumer prop can override. The
   * component-managed keys are `transitionDuration` and
   * `transitionTimingFunction`. When `prefers-reduced-motion: reduce` is
   * active, the transition keys are omitted entirely.
   */
  style?: React.CSSProperties;
  /**
   * Additional inline styles merged onto the backdrop element. Same
   * precedence rules apply.
   */
  backdropStyle?: React.CSSProperties;
}
