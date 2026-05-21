import type * as React from 'react';

/**
 * Tooltip placement preference passed to {@link useTooltip}.
 *
 * Resolved at render time by {@link computePosition}. `'auto'` picks the
 * placement with the most viewport room (see compute-position.ts for the
 * exact algorithm).
 *
 * @public
 */
export type TooltipPlacement = 'top' | 'right' | 'bottom' | 'left' | 'auto';

/**
 * Resolved placement returned by {@link computePosition}.
 *
 * Always concrete (never `'auto'`) — `'auto'` is collapsed to one of the
 * four cardinal placements based on viewport room.
 *
 * @public
 */
export type ResolvedTooltipPlacement = 'top' | 'right' | 'bottom' | 'left';

/**
 * Options for {@link useTooltip}.
 *
 * @public
 */
export interface UseTooltipOptions {
  /**
   * Stable identifier used to wire `aria-describedby` (on the trigger) to
   * `id` (on the tooltip outlet). Falls back to `React.useId()` when omitted.
   * Mirrors the {@link useDisclosure} pattern at
   * `src/disclosure/use-disclosure.ts:40` so the hook's hook-call shape is
   * identical whether or not `id` is provided.
   */
  id?: string;
  /**
   * Placement preference. Default `'top'`. `'auto'` picks the placement with
   * the most viewport room at measure time.
   */
  placement?: TooltipPlacement;
  /**
   * Show delay in milliseconds for HOVER (mouseenter → show). Defaults to
   * `--shell-tooltip-show-delay` (400 ms). Focus is always immediate
   * regardless of this value (a11y best practice — keyboard users should
   * not wait).
   */
  showDelayMs?: number;
  /**
   * Hide delay in milliseconds for HOVER (mouseleave → hide). Defaults to
   * `--shell-tooltip-hide-delay` (100 ms). Blur is always immediate.
   */
  hideDelayMs?: number;
}

/**
 * Trigger props returned by {@link UseTooltipResult.getTriggerProps}.
 *
 * Spread onto the trigger element (the element that, when hovered or
 * focused, surfaces the tooltip).
 *
 * @public
 */
export interface UseTooltipTriggerProps {
  /**
   * Ref captured by {@link useTooltip} so {@link computePosition} can read
   * the trigger's bounding rect on each (re-)measure. The hook supplies a
   * stable callback ref; consumers that need their own ref on the trigger
   * should compose via a callback-ref merger.
   */
  ref: React.RefCallback<HTMLElement>;
  /** Wires the trigger to the tooltip outlet's `id`. */
  'aria-describedby': string;
  onMouseEnter: (event: React.MouseEvent<HTMLElement>) => void;
  onMouseLeave: (event: React.MouseEvent<HTMLElement>) => void;
  onFocus: (event: React.FocusEvent<HTMLElement>) => void;
  onBlur: (event: React.FocusEvent<HTMLElement>) => void;
}

/**
 * Tooltip outlet props returned by {@link UseTooltipResult.getTooltipProps}.
 *
 * Spread onto `<Tooltip>` (or any consumer-defined outlet element that
 * implements the same contract).
 *
 * @public
 */
export interface UseTooltipProps {
  /**
   * Ref captured by {@link useTooltip} so {@link computePosition} can read
   * the tooltip's bounding rect on each (re-)measure.
   */
  ref: React.RefCallback<HTMLElement>;
  /** Wired to the trigger's `aria-describedby`. */
  id: string;
  /** ARIA role — fixed to `'tooltip'`. */
  role: 'tooltip';
  /**
   * `true` when the tooltip should NOT be visible (closed). `<Tooltip>`
   * uses this to gate rendering — when `hidden` the outlet returns `null`
   * so positioning math is skipped entirely while closed.
   */
  hidden: boolean;
  /**
   * Inline style with the computed `position: fixed` + `top` / `left`.
   * Component-managed keys; consumer keys on `<Tooltip style={…}>` win
   * on collision per A17.
   */
  style: React.CSSProperties;
}

/**
 * Return shape of {@link useTooltip}.
 *
 * @public
 */
export interface UseTooltipResult {
  /** Current open state (hover OR focus active). */
  open: boolean;
  /** Imperatively open the tooltip (bypasses hover/focus delay). */
  show: () => void;
  /** Imperatively close the tooltip. */
  hide: () => void;
  /**
   * Returns props to spread onto the trigger element — see
   * {@link UseTooltipTriggerProps}.
   */
  getTriggerProps: () => UseTooltipTriggerProps;
  /**
   * Returns props to spread onto the tooltip outlet — see
   * {@link UseTooltipProps}.
   */
  getTooltipProps: () => UseTooltipProps;
}

/**
 * Props for `<Tooltip>` — the single styled outlet that renders the
 * `role='tooltip'` container with `position: fixed` + computed `top` / `left`.
 *
 * Spread the bundle returned by {@link UseTooltipResult.getTooltipProps}
 * onto `<Tooltip>` (e.g. `<Tooltip {...getTooltipProps()}>Help text</Tooltip>`).
 *
 * @public
 */
export interface TooltipProps {
  /** Tooltip id — wired to the trigger's `aria-describedby`. Required. */
  id: string;
  /** ARIA role — must be `'tooltip'`. */
  role: 'tooltip';
  /**
   * `true` when the tooltip is closed. `<Tooltip>` short-circuits to
   * `null` when hidden so the positioner doesn't run while closed.
   */
  hidden: boolean;
  /** Ref captured by {@link useTooltip} for `getBoundingClientRect()`. */
  ref: React.RefCallback<HTMLElement>;
  /** Tooltip content. */
  children?: React.ReactNode;
  /**
   * Optional className applied to the tooltip container element. The
   * container's stable hook class is `shell-tooltip`; the consumer's
   * className is appended after it.
   */
  className?: string;
  /**
   * Additional inline styles merged onto the tooltip container.
   *
   * **A17 style-precedence (load-bearing):** consumer keys win on collision;
   * component-managed keys provide defaults that any consumer prop can
   * override. Component-managed keys are `position`, `top`, `left`,
   * `transitionDuration`, `transitionTimingFunction`, `transform`, and
   * `opacity`. `top` and `left` are the most consumer-overridden surface
   * (the positioning result), so the A17 test pins them specifically.
   * When `prefers-reduced-motion: reduce` is active, the transition keys
   * are omitted entirely (consumer keys still flow through).
   */
  style?: React.CSSProperties;
}
