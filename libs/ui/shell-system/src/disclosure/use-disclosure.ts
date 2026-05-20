import * as React from 'react';

import type {
  UseDisclosureContentProps,
  UseDisclosureOptions,
  UseDisclosureResult,
  UseDisclosureTriggerProps,
} from './types';

/**
 * Headless disclosure state machine + a11y prop bundler.
 *
 * Mirrors the project's controlled/uncontrolled convention (see
 * `src/shell/shell.tsx`'s `collapsed` / `defaultCollapsed` / `onCollapsedChange`
 * triple): the `open` prop is the controlled source of truth when supplied;
 * otherwise internal state initialized from `defaultOpen` is used.
 * `onOpenChange` fires in BOTH modes — only the internal `useState` write is
 * skipped when controlled.
 *
 * @example
 * ```tsx
 * function Drawer() {
 *   const { getTriggerProps, getContentProps, open } = useDisclosure({ defaultOpen: false });
 *   return (
 *     <>
 *       <button {...getTriggerProps()}>Toggle</button>
 *       <div {...getContentProps()}>{open ? 'Drawer body' : null}</div>
 *     </>
 *   );
 * }
 * ```
 *
 * @public
 */
export function useDisclosure(options: UseDisclosureOptions = {}): UseDisclosureResult {
  const { id, open: controlledOpen, defaultOpen = false, onOpenChange } = options;

  // SSR-stable id for aria-controls / id wiring. Always-call useId so the
  // hook's hook-call shape is identical whether or not `id` is provided.
  const generatedId = React.useId();
  const resolvedId = id ?? generatedId;

  // Uncontrolled state. Initialized once from `defaultOpen`. When the consumer
  // is in controlled mode (`open` !== undefined) this state is dead — the
  // controlled prop wins on every read and we skip the setState in writers.
  const [internalOpen, setInternalOpen] = React.useState<boolean>(defaultOpen);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  // Refs so writer identity is stable across renders. Writers read the latest
  // controlled flag / current open / callback through these to avoid the
  // identity-churn that would otherwise force getTriggerProps / getContentProps
  // to allocate new objects on every render.
  const isControlledRef = React.useRef(isControlled);
  isControlledRef.current = isControlled;
  const openRef = React.useRef(open);
  openRef.current = open;
  const onOpenChangeRef = React.useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  const setOpen = React.useCallback((next: boolean) => {
    if (!isControlledRef.current) {
      setInternalOpen(next);
    }
    onOpenChangeRef.current?.(next);
  }, []);

  const show = React.useCallback(() => {
    setOpen(true);
  }, [setOpen]);

  const hide = React.useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  const toggle = React.useCallback(() => {
    setOpen(!openRef.current);
  }, [setOpen]);

  // getTriggerProps / getContentProps depend only on `resolvedId`, `open`, and
  // `toggle`. `toggle` is stable, `resolvedId` is stable, so identity churn is
  // bounded to renders where `open` actually changed — which is the consumer
  // contract anyway (the trigger's aria-expanded and the content's hidden have
  // to change when open changes).
  const getTriggerProps = React.useCallback(
    (): UseDisclosureTriggerProps => ({
      type: 'button',
      'aria-expanded': open,
      'aria-controls': resolvedId,
      onClick: toggle,
    }),
    [open, resolvedId, toggle],
  );

  const getContentProps = React.useCallback(
    (): UseDisclosureContentProps => ({
      id: resolvedId,
      hidden: !open,
      'aria-hidden': !open,
    }),
    [open, resolvedId],
  );

  return {
    open,
    show,
    hide,
    toggle,
    getTriggerProps,
    getContentProps,
  };
}
