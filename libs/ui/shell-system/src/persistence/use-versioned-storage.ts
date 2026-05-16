import * as React from 'react';

/**
 * Stored payload envelope. Every write goes through this shape so the
 * stored bytes always carry their schema version alongside the data.
 *
 * Read-path policy:
 *   - Valid envelope at `currentVersion`           → return `data`.
 *   - Valid envelope at a different version        → `migrate(data, fromVersion)`.
 *   - Unversioned payload (legacy / pre-envelope)  → `migrate(raw, 0)`.
 *   - Corrupt JSON / non-object root               → fire `onMigrationFailure`,
 *     fall back to `fallback`.
 *   - `migrate` returns `null`                     → discard, fall back to
 *     `fallback`, fire `onMigrationFailure`.
 */
interface VersionedEnvelope<T> {
  version: number;
  data: T;
}

export interface VersionedStorageOptions<T> {
  /**
   * The schema version the consumer currently writes. Every successful
   * write stores `{ version: currentVersion, data }`. On read, payloads
   * already at this version are returned as-is (no migrator invocation).
   */
  currentVersion: number;
  /**
   * Upgrade or discard a stored payload. Called when the read payload's
   * version differs from `currentVersion`, OR when the stored payload is
   * unversioned (`fromVersion === 0`). Return the upgraded value to
   * adopt it (the next write will re-stamp it at `currentVersion`), or
   * return `null` to discard and fall back to `fallback`.
   *
   * `legacy` is `unknown` — migrators are responsible for validating
   * the shape before they trust it.
   */
  migrate: (legacy: unknown, fromVersion: number) => T | null;
  /**
   * Storage backend. Defaults to `window.localStorage` when available.
   * Pass a custom `Storage` (sessionStorage, an in-memory mock, an
   * IndexedDB-backed shim) to swap the backend without changing the
   * primitive's surface. SSR-safe: when `window` is undefined AND no
   * `storage` is provided, the hook returns `fallback` and never writes.
   */
  storage?: Storage;
  /**
   * Optional observability hook fired exactly once per failed read —
   * either corrupt JSON, malformed envelope, or `migrate` returning
   * `null`. `fromVersion` is `0` for unversioned legacy payloads and
   * for corrupt-JSON cases (we don't know the source version).
   *
   * Consumers can wire this to Sentry, dev-warning toasts, or analytics
   * to observe how often migrations fall back in the wild.
   */
  onMigrationFailure?: (key: string, fromVersion: number) => void;
}

export type VersionedStorageUpdater<T> = T | ((prev: T) => T);

/**
 * `useVersionedStorage` — schema-versioned wrapper around any
 * synchronous `Storage` backend. The companion to (and engine under)
 * `useLocalStorageLayout`, generalized to any persisted shape so
 * consumers can carry `version` from day one and migrate without
 * silently corrupting state on shape changes.
 *
 * Behavior:
 * - On mount, reads `storage.getItem(key)` and parses the envelope.
 *   See `VersionedStorageOptions` for the full read-path policy.
 * - The writer accepts either a value OR `(prev) => next`. Every write
 *   stamps the envelope at `currentVersion`, regardless of how the
 *   value was derived. This means the very first write after a
 *   migration upgrades the stored bytes to the new version.
 * - The writer is identity-stable so consumers can pass it to
 *   controlled-prop callbacks. Quota and serialization errors are
 *   caught and surfaced via a single dev-mode `console.warn`.
 * - Key changes: when `key` changes between renders, the hook re-reads
 *   under the new key (effect runs after the render). Reads and writes
 *   are always against the latest key.
 * - SSR-safe: a `typeof window === 'undefined'` guard returns
 *   `fallback` without touching storage. Pass an explicit `storage`
 *   option to opt into a server-side backend (rare; usually you don't
 *   want to persist anything on the server).
 */
export function useVersionedStorage<T>(
  key: string,
  fallback: T,
  options: VersionedStorageOptions<T>,
): [T, (next: VersionedStorageUpdater<T>) => void] {
  // Refs hold the loose, every-render-mutable inputs so the writer
  // identity stays stable across renders. Reading via .current means
  // a render that supplies a new migrator / fallback / failure-handler
  // takes effect on the NEXT write without re-creating the callback.
  const keyRef = React.useRef(key);
  keyRef.current = key;
  const fallbackRef = React.useRef(fallback);
  fallbackRef.current = fallback;
  const optionsRef = React.useRef(options);
  optionsRef.current = options;

  const [value, setValue] = React.useState<T>(() => readFromStorage(key, fallback, options));

  // Re-read when `key` changes after mount. Skip the initial mount cycle
  // since useState already seeded from the same key.
  const previousKeyRef = React.useRef(key);
  React.useEffect(() => {
    if (previousKeyRef.current === key) return;
    previousKeyRef.current = key;
    setValue(readFromStorage(key, fallbackRef.current, optionsRef.current));
  }, [key]);

  const write = React.useCallback((next: VersionedStorageUpdater<T>) => {
    setValue((prev) => {
      const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
      const storage = resolveStorage(optionsRef.current.storage);
      if (storage !== null) {
        try {
          const envelope: VersionedEnvelope<T> = {
            version: optionsRef.current.currentVersion,
            data: resolved,
          };
          storage.setItem(keyRef.current, JSON.stringify(envelope));
        } catch (err) {
          if (process.env.NODE_ENV !== 'production') {
            const message = err instanceof Error ? err.message : 'unknown error';
            console.warn(
              `[shell-system] useVersionedStorage: failed to write key '${keyRef.current}' — ${message}`,
            );
          }
        }
      }
      return resolved;
    });
  }, []);

  return [value, write];
}

function resolveStorage(override: Storage | undefined): Storage | null {
  if (override !== undefined) return override;
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

/**
 * Synchronous read + migration. Returns the data to seed `useState`
 * with. Fires `onMigrationFailure` on every failure path so consumers
 * can observe migrations in the wild.
 */
function readFromStorage<T>(key: string, fallback: T, options: VersionedStorageOptions<T>): T {
  const storage = resolveStorage(options.storage);
  if (storage === null) return fallback;

  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    // Storage access blocked entirely (e.g. third-party cookies).
    // Treat as a fresh read; no failure callback because there is
    // nothing observably-corrupted to report.
    return fallback;
  }
  if (raw === null) return fallback;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    options.onMigrationFailure?.(key, 0);
    return fallback;
  }

  if (isVersionedEnvelope(parsed)) {
    if (parsed.version === options.currentVersion) {
      return parsed.data as T;
    }
    const migrated = options.migrate(parsed.data, parsed.version);
    if (migrated === null) {
      options.onMigrationFailure?.(key, parsed.version);
      return fallback;
    }
    return migrated;
  }

  // Unversioned legacy payload — treat as v0 and let the migrator decide.
  const migrated = options.migrate(parsed, 0);
  if (migrated === null) {
    options.onMigrationFailure?.(key, 0);
    return fallback;
  }
  return migrated;
}

function isVersionedEnvelope(value: unknown): value is VersionedEnvelope<unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as { version?: unknown; data?: unknown };
  return typeof v.version === 'number' && 'data' in v;
}
