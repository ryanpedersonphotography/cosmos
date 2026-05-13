import * as React from 'react';
import type { SerializedShellLayout } from '../types/layout';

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
 * - The writer is identity-stable so it is safe to pass to controlled-prop
 *   callbacks. Each call writes via `localStorage.setItem`; quota errors
 *   are caught and surfaced via a single dev-mode `console.warn`.
 * - SSR-safe: a `typeof window === 'undefined'` guard returns `fallback`
 *   without ever touching `localStorage`.
 *
 * @example
 *   const [layout, setLayout] = useLocalStorageLayout('my-ide.layout');
 *   return (
 *     <Shell
 *       sizes={layout?.shell?.sizes}
 *       onSizesChange={(sizes) =>
 *         setLayout({ ...layout, shell: { ...layout?.shell, sizes } })
 *       }
 *     >
 *       ...
 *     </Shell>
 *   );
 */
export function useLocalStorageLayout(
  key: string,
  fallback?: SerializedShellLayout,
): [SerializedShellLayout | undefined, (next: SerializedShellLayout) => void] {
  const [value, setValue] = React.useState<SerializedShellLayout | undefined>(
    () => readFromStorage(key, fallback),
  );

  const writtenKeyRef = React.useRef(key);
  writtenKeyRef.current = key;

  const write = React.useCallback((next: SerializedShellLayout) => {
    setValue(next);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(writtenKeyRef.current, JSON.stringify(next));
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          `[shell-system] useLocalStorageLayout: failed to write key '${writtenKeyRef.current}' — ${(err as Error)?.message ?? 'unknown error'}`,
        );
      }
    }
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
