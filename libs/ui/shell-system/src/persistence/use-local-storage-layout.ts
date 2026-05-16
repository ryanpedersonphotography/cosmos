import type { SerializedShellLayout } from '../types/layout';
import { useVersionedStorage } from './use-versioned-storage';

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
 * Internals: built on `useVersionedStorage` with `currentVersion: 1` and a
 * passthrough migrator that adopts any prior payload as-is. This bakes
 * versioning into newly-written entries (`{ version: 1, data: … }`) while
 * preserving backward compatibility with already-stored unversioned values
 * — they're treated as v0 and adopted without modification, then re-stamped
 * at v1 on the next write. The public API of this hook is unchanged;
 * consumers wanting custom migrations should reach for `useVersionedStorage`
 * directly with their own schema version + migrator.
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
): [SerializedShellLayout | undefined, (next: SerializedShellLayoutUpdater) => void] {
  const [value, write] = useVersionedStorage<SerializedShellLayout | undefined>(
    key,
    fallback,
    LAYOUT_STORAGE_OPTIONS,
  );

  // The function-updater shape `(prev) => SerializedShellLayout` returned
  // by useLocalStorageLayout's writer is assignable to useVersionedStorage's
  // `(prev) => SerializedShellLayout | undefined` (the non-optional return
  // type is a subtype). Passing `next` directly typechecks.
  return [value, write];
}

/**
 * Module-level options literal keeps the migrator identity stable across
 * renders (otherwise every render would seed `useVersionedStorage` with
 * a fresh options object, which is fine because optionsRef captures it,
 * but stable identity is cheaper and clearer).
 *
 * `currentVersion: 1` is the first versioned shape for SerializedShellLayout.
 * The passthrough migrator means any pre-Phase-4 payload (v0, unversioned)
 * is adopted as-is — there's no shape change in this phase, only the
 * envelope is new. A future SerializedShellLayout shape change would bump
 * `currentVersion` and grow the migrator into a real upgrade function.
 */
const LAYOUT_STORAGE_OPTIONS = {
  currentVersion: 1,
  migrate: (legacy: unknown, _fromVersion: number): SerializedShellLayout | undefined =>
    legacy as SerializedShellLayout | undefined,
} as const;
