import * as React from 'react';

import { STABLE_WRITERS, getServerSnapshot, getSnapshot, subscribe } from './toast-context';
import type { UseToastResult } from './types';

/**
 * Headless toast hook. Returns the current FIFO `toasts` queue plus
 * stable `push`, `dismiss`, and `clear` writers. No DOM is rendered —
 * mount a `<Toaster>` somewhere in the tree to surface the queue.
 *
 * # Module-singleton store (no provider required)
 *
 * The hook reads from a module-singleton store rather than a React
 * context. Two implications:
 *
 * - A `<Toaster>` outlet is NOT required for `useToast()` to function
 *   — pushes accumulate in the queue and are surfaced as soon as a
 *   Toaster mounts. Tests can introspect the queue without rendering.
 * - All `<Toaster>` instances share one queue. This mirrors the
 *   established consumer-app pattern (one top-level toast outlet per
 *   workspace) and avoids the "which Toaster does this toast belong
 *   to?" question. Consumers wanting multiple disjoint stacks should
 *   compose their own queue + outlet using the same module helpers.
 *
 * # `aria-live` assertion-level (A18 resolution)
 *
 * Per-toast: `{ level: 'info' | 'warning' | 'error' }` maps onto the
 * rendered node's `aria-live` value. `'error'` produces
 * `aria-live="assertive"`; everything else produces `aria-live="polite"`.
 * The `<Toaster>` container itself is `aria-live="polite"` (precedent:
 * `src/panel/panel-context-menu-default.tsx:355`). Inner `aria-live`
 * overrides outer per the ARIA Live Regions spec, so error toasts
 * announce immediately even inside a polite region.
 *
 * See {@link ToastLevel} for the full trade-off vs. the other three
 * options the roadmap enumerates.
 *
 * # Queue cap + auto-dismiss
 *
 * FIFO with a cap from `--shell-toast-stack-max` (default 3). Overflow
 * drops the oldest toast and emits a dev warn. Per-toast `durationMs`
 * defaults from `--shell-toast-duration` (5000 ms). Pass `Infinity` to
 * disable auto-dismiss for a sticky toast.
 *
 * @example
 * ```tsx
 * import { useToast, Toaster } from 'shell-system';
 *
 * function SaveButton() {
 *   const { push } = useToast();
 *   return (
 *     <button
 *       onClick={() => push({ title: 'Saved', level: 'info', durationMs: 4000 })}
 *     >
 *       Save
 *     </button>
 *   );
 * }
 *
 * function App() {
 *   return (
 *     <>
 *       <SaveButton />
 *       <Toaster />
 *     </>
 *   );
 * }
 * ```
 *
 * @public
 */
export function useToast(): UseToastResult {
  const toasts = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    toasts,
    push: STABLE_WRITERS.push,
    dismiss: STABLE_WRITERS.dismiss,
    clear: STABLE_WRITERS.clear,
  };
}
