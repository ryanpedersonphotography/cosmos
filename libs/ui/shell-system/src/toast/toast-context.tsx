import * as React from 'react';

import type { PushToastInput, ToastDescriptor } from './types';

/**
 * Default queue cap when `--shell-toast-stack-max` cannot be resolved
 * (SSR, jsdom without computed-style support, or no provider scope).
 * Mirrors the foundation token value so the JS-side and CSS-side
 * defaults agree.
 */
const DEFAULT_STACK_MAX = 3;

/**
 * Module-singleton store backing `useToast` and `<Toaster>`. A vanilla
 * "external store" (`useSyncExternalStore`-compatible) so that:
 *
 * - `useToast()` works without a provider — sibling-of-`<Toaster>`
 *   consumers (the documented Shape example) can call `push` directly.
 * - Identity of `push` / `dismiss` / `clear` is stable for the
 *   lifetime of the module — no re-render cascades when a parent
 *   re-renders.
 * - `<Toaster>` subscribes to the same store and re-renders only when
 *   the queue actually changes.
 *
 * Per-`<Toaster>` overrides for stackMax (e.g. a Toaster mounted with a
 * custom max via the resolved CSS var) are intentionally not modeled
 * here — the store reads the cap from a module-scope ref that the
 * `<Toaster>` outlet keeps current via a layout effect (see
 * `toaster.tsx`). For the no-Toaster-mounted case the default applies.
 */
type Listener = () => void;

let queue: readonly ToastDescriptor[] = [];
const listeners = new Set<Listener>();
let stackMax = DEFAULT_STACK_MAX;
let idCounter = 0;

/**
 * Frozen empty snapshot reused on every SSR / no-data read. Keeping it
 * referentially stable means `useSyncExternalStore`'s getServerSnapshot
 * never tears between renders.
 */
const EMPTY_SNAPSHOT: readonly ToastDescriptor[] = Object.freeze([]);

function emit(): void {
  for (const listener of listeners) listener();
}

function generateId(): string {
  idCounter += 1;
  return `toast-${idCounter}`;
}

function pushImpl(input: PushToastInput): string {
  const id = input.id ?? generateId();
  const toast: ToastDescriptor = { ...input, id };
  let next = [...queue, toast];
  if (next.length > stackMax) {
    // FIFO overflow: drop the OLDEST (head). Dev warn matches the
    // verbatim format mandated by the spec.
    const dropped = next.length;
    next = next.slice(next.length - stackMax);
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[shell-system] useToast: queue overflow at ${dropped} — oldest dropped`);
    }
  }
  queue = next;
  emit();
  return id;
}

function dismissImpl(id: string): void {
  const next = queue.filter((t) => t.id !== id);
  if (next.length === queue.length) return;
  queue = next;
  emit();
}

function clearImpl(): void {
  if (queue.length === 0) return;
  queue = EMPTY_SNAPSHOT;
  emit();
}

/**
 * Subscribe to queue changes. Returns an unsubscribe function. Used by
 * `useSyncExternalStore` in both `useToast` (so consumers can react to
 * queue length) and `<Toaster>` (so the outlet re-renders on push /
 * dismiss / clear).
 */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Snapshot reader for `useSyncExternalStore`. */
export function getSnapshot(): readonly ToastDescriptor[] {
  return queue;
}

/** Server snapshot reader — always the empty array. */
export function getServerSnapshot(): readonly ToastDescriptor[] {
  return EMPTY_SNAPSHOT;
}

/** Stable writer identities exported for the hook. */
export const push = pushImpl;
export const dismiss = dismissImpl;
export const clear = clearImpl;

/**
 * Setter used by `<Toaster>` to reflect a resolved
 * `--shell-toast-stack-max` value back into the store. Falls back to
 * the default when called with a non-finite or non-positive value.
 */
export function setStackMax(next: number): void {
  if (!Number.isFinite(next) || next < 1) {
    stackMax = DEFAULT_STACK_MAX;
    return;
  }
  stackMax = Math.floor(next);
}

/** Read the current cap. Exposed for tests. */
export function getStackMax(): number {
  return stackMax;
}

/**
 * Test-only: reset the entire module state. Vitest runs share module
 * state across `describe` blocks; without an escape hatch a test that
 * pushed toasts would leak into the next test.
 *
 * Not exported from `src/index.ts` — accessible only via deep import
 * from tests in `tests/use-toast.test.tsx` and `tests/toaster.test.tsx`.
 */
export function __resetForTesting(): void {
  queue = EMPTY_SNAPSHOT;
  listeners.clear();
  stackMax = DEFAULT_STACK_MAX;
  idCounter = 0;
}

/**
 * Stable `useToast` result. Hook readers all return the same writer
 * identities (module-level functions), so destructured writers stay
 * stable across renders — safe to use as effect dependencies.
 */
export const STABLE_WRITERS = {
  push: pushImpl,
  dismiss: dismissImpl,
  clear: clearImpl,
} as const;

/**
 * React 19: a no-op context kept in place for forward-compatible scoping.
 * Today every `useToast` consumer reads the singleton store directly —
 * keeping the context export means consumers wanting a scoped Toaster
 * surface (multiple disjoint stacks) can wrap a future provider without
 * a public API break.
 */
export const ToastContext = React.createContext<null>(null);
