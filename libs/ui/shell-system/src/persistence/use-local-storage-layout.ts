import * as React from 'react';
import type { SerializedShellLayout } from '../types/layout';

export type SerializedShellLayoutUpdater =
  | SerializedShellLayout
  | ((prev: SerializedShellLayout | undefined) => SerializedShellLayout);

/**
 * `useLocalStorageLayout` — opt-in localStorage adapter for
 * `SerializedShellLayout`. The library has no hard dependency on this;
 * consumers may swap in IndexedDB, server sync, or any other backend by
 * wiring the controlled `sizes` / `collapsed` / `layout` props directly.
 *
 * Behavior:
 * - On mount, reads `localStorage.getItem(key)` and `JSON.parse`s the value.
 *   If reading or parsing fails (corruption, quota errors, blocked storage),
 *   falls back to `fallback`.
 * - The writer accepts either a value OR a `(prev) => next` function (like
 *   `useState`'s setter) — use the function form when multiple updates may
 *   land in the same tick to avoid stale-closure overwrites.
 * - The writer is identity-stable so it is safe to pass to controlled-prop
 *   callbacks. Each call writes via `localStorage.setItem`; quota errors
 *   are caught and surfaced via a single dev-mode `console.warn`.
 * - Key changes: when the `key` argument changes between renders, the hook
 *   re-reads from `localStorage` under the new key (effect runs after the
 *   render). Reads and writes are always against the latest key.
 * - SSR-safe: a `typeof window === 'undefined'` guard returns `fallback`
 *   without ever touching `localStorage`.
 *
 * @example
 *   const [layout, setLayout] = useLocalStorageLayout('my-ide.layout');
 *   return (
 *     <Shell
 *       sizes={layout?.shell?.sizes}
 *       onSizesChange={(sizes) =>
 *         setLayout((prev) => ({ ...prev, shell: { ...prev?.shell, sizes } }))
 *       }
 *     >
 *       ...
 *     </Shell>
 *   );
 */
export function useLocalStorageLayout(
  key: string,
  fallback?: SerializedShellLayout,
): [
  SerializedShellLayout | undefined,
  (next: SerializedShellLayoutUpdater) => void,
] {
  const [value, setValue] = React.useState<SerializedShellLayout | undefined>(
    () => readFromStorage(key, fallback),
  );

  const keyRef = React.useRef(key);
  keyRef.current = key;
  const fallbackRef = React.useRef(fallback);
  fallbackRef.current = fallback;

  // Re-read when `key` changes after mount. Skip the initial-mount cycle
  // since useState already seeded from the same key.
  const previousKeyRef = React.useRef(key);
  React.useEffect(() => {
    if (previousKeyRef.current === key) return;
    previousKeyRef.current = key;
    setValue(readFromStorage(key, fallbackRef.current));
  }, [key]);

  const write = React.useCallback((next: SerializedShellLayoutUpdater) => {
    setValue((prev) => {
      const resolved =
        typeof next === 'function'
          ? (next as (
              p: SerializedShellLayout | undefined,
            ) => SerializedShellLayout)(prev)
          : next;
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(
            keyRef.current,
            JSON.stringify(resolved),
          );
        } catch (err) {
          if (process.env.NODE_ENV !== 'production') {
            console.warn(
              `[shell-system] useLocalStorageLayout: failed to write key '${keyRef.current}' — ${(err as Error)?.message ?? 'unknown error'}`,
            );
          }
        }
      }
      return resolved;
    });
  }, []);

  return [value, write];
}

function readFromStorage(
  key: string,
  fallback: SerializedShellLayout | undefined,
): SerializedShellLayout | undefined {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as SerializedShellLayout;
  } catch {
    return fallback;
  }
}
