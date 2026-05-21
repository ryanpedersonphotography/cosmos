import type * as React from 'react';

/**
 * Options for {@link useDisclosure}.
 *
 * Mirrors the controlled/uncontrolled convention used elsewhere in the project
 * (notably {@link Shell}'s `collapsed` / `defaultCollapsed` / `onCollapsedChange`
 * pair): `open` is the controlled prop, `defaultOpen` is the uncontrolled
 * initial value, and `onOpenChange` fires on every state-change call in BOTH
 * modes.
 *
 * @public
 */
export interface UseDisclosureOptions {
  /**
   * Stable identifier used to wire `aria-controls` (on the trigger) to `id`
   * (on the content). Falls back to `React.useId()` when omitted so consumers
   * who don't care about SSR-stable ids get matched pairs for free.
   */
  id?: string;
  /**
   * Controlled open state. When provided, `useDisclosure` does NOT update
   * internal state in response to `show` / `hide` / `toggle`; the consumer is
   * the source of truth and is expected to react to `onOpenChange` by
   * re-rendering with the next `open` value.
   *
   * `onOpenChange` still fires in controlled mode — only the internal
   * `useState` write is skipped (matches Shell's `controlledCollapsed` /
   * `onCollapsedChange` behavior).
   */
  open?: boolean;
  /**
   * Uncontrolled initial open state. Ignored when `open` is provided.
   * Defaults to `false`.
   */
  defaultOpen?: boolean;
  /**
   * Fires on every call to `show` / `hide` / `toggle`, in both controlled and
   * uncontrolled modes. Receives the next `open` value.
   */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Trigger element props returned by {@link UseDisclosureResult.getTriggerProps}.
 *
 * The hook intentionally produces a narrow subset of button props so consumers
 * can spread the result onto any focusable element without colliding with
 * their own handlers.
 *
 * @public
 */
export interface UseDisclosureTriggerProps {
  type: 'button';
  'aria-expanded': boolean;
  'aria-controls': string;
  onClick: (event: React.MouseEvent<HTMLElement>) => void;
}

/**
 * Content element props returned by {@link UseDisclosureResult.getContentProps}.
 *
 * `role` is intentionally absent — consumers add their own (`dialog`,
 * `region`, `menu`, etc.) per their use case.
 *
 * @public
 */
export interface UseDisclosureContentProps {
  id: string;
  hidden: boolean;
  'aria-hidden': boolean;
}

/**
 * Return shape of {@link useDisclosure}.
 *
 * @public
 */
export interface UseDisclosureResult {
  /** Current open state — reflects the controlled prop when controlled. */
  open: boolean;
  /** Set open to `true`. Fires `onOpenChange(true)`. */
  show: () => void;
  /** Set open to `false`. Fires `onOpenChange(false)`. */
  hide: () => void;
  /** Toggle open. Fires `onOpenChange(!current)`. */
  toggle: () => void;
  /**
   * Returns props to spread onto the trigger element (typically a `<button>`).
   * Produces `aria-expanded`, `aria-controls`, `type='button'`, and an
   * `onClick` that calls `toggle`.
   */
  getTriggerProps: () => UseDisclosureTriggerProps;
  /**
   * Returns props to spread onto the content element. Produces the stable
   * `id` (matched by the trigger's `aria-controls`), `hidden`, and
   * `aria-hidden`. The consumer is free to add their own `role`.
   */
  getContentProps: () => UseDisclosureContentProps;
}
