import * as React from 'react';
import type {
  SavedConfigurationsStorage,
  ToolConfiguration,
} from './types';

export interface UseSavedToolConfigurationsOptions {
  /**
   * Storage adapter. Defaults to a localStorage-backed implementation keyed
   * by `localStoragePrefix` + toolId.
   */
  storage?: SavedConfigurationsStorage;
  /** Prefix for default-storage keys. Defaults to `'shell-system.tool-config.'`. */
  localStoragePrefix?: string;
}

export interface UseSavedToolConfigurationsResult {
  /** Saved configurations keyed by toolId (always tagged `source: 'saved'`). */
  configurations: Record<string, ToolConfiguration<unknown>[]>;
  /** Persist a new (or replacement) configuration for a tool. */
  save: (toolId: string, configuration: ToolConfiguration<unknown>) => void;
  /** Remove a configuration by id. */
  remove: (toolId: string, configId: string) => void;
  /** Replace the full saved-config array for a tool. */
  replaceAll: (toolId: string, configurations: ToolConfiguration<unknown>[]) => void;
  /** Wipe every saved configuration for every tool. */
  clear: () => void;
}

/**
 * `useSavedToolConfigurations` — opt-in storage for user-created tool
 * configurations. Surfaces saved configs alongside built-ins via
 * `AddToolMenu.savedConfigurations`. Storage is pluggable; the default is
 * SSR-safe `localStorage`.
 *
 * The hook tracks WHICH toolIds have been touched in this session — saved
 * configs for tools the consumer never read or wrote stay unread until
 * needed (lazy per-tool read on first access). This avoids enumerating
 * every catalog tool on mount.
 *
 * @example
 *   const { configurations, save, remove } = useSavedToolConfigurations();
 *
 *   // User clicks "Save as preset…" while editing a Node Map:
 *   save('node-map', {
 *     id: 'my-preset',
 *     label: 'My favorite layout',
 *     params: { layout: 'force', strength: 0.7 },
 *     source: 'saved',
 *   });
 *
 *   // Surface in the picker:
 *   <AddToolMenu registry={registry} savedConfigurations={configurations} onPick={…} />
 */
export function useSavedToolConfigurations(
  options: UseSavedToolConfigurationsOptions = {},
): UseSavedToolConfigurationsResult {
  const storage = React.useMemo<SavedConfigurationsStorage>(
    () =>
      options.storage ??
      createLocalStorageAdapter(
        options.localStoragePrefix ?? 'shell-system.tool-config.',
      ),
    [options.storage, options.localStoragePrefix],
  );

  const [configurations, setConfigurations] = React.useState<
    Record<string, ToolConfiguration<unknown>[]>
  >({});

  const ensureLoaded = React.useCallback(
    (toolId: string) => {
      setConfigurations((prev) => {
        if (toolId in prev) return prev;
        const loaded = storage.read(toolId).map(stamp);
        return { ...prev, [toolId]: loaded };
      });
    },
    [storage],
  );

  const save = React.useCallback(
    (toolId: string, configuration: ToolConfiguration<unknown>) => {
      setConfigurations((prev) => {
        const list = prev[toolId] ?? storage.read(toolId).map(stamp);
        const stamped = stamp(configuration);
        const existing = list.findIndex((c) => c.id === stamped.id);
        const next =
          existing >= 0
            ? list.map((c, i) => (i === existing ? stamped : c))
            : [...list, stamped];
        storage.write(toolId, next);
        return { ...prev, [toolId]: next };
      });
    },
    [storage],
  );

  const remove = React.useCallback(
    (toolId: string, configId: string) => {
      setConfigurations((prev) => {
        const list = prev[toolId] ?? storage.read(toolId).map(stamp);
        const next = list.filter((c) => c.id !== configId);
        storage.write(toolId, next);
        return { ...prev, [toolId]: next };
      });
    },
    [storage],
  );

  const replaceAll = React.useCallback(
    (toolId: string, next: ToolConfiguration<unknown>[]) => {
      const stamped = next.map(stamp);
      storage.write(toolId, stamped);
      setConfigurations((prev) => ({ ...prev, [toolId]: stamped }));
    },
    [storage],
  );

  const clear = React.useCallback(() => {
    setConfigurations((prev) => {
      for (const toolId of Object.keys(prev)) storage.write(toolId, []);
      return {};
    });
  }, [storage]);

  // Convenience: expose `ensureLoaded` indirectly via `configurations[toolId]
  // ?? []` in consumer code. Most consumers iterate keys they care about, so
  // we attach a stable getter that lazily hydrates on first read.
  const proxied = React.useMemo<Record<string, ToolConfiguration<unknown>[]>>(
    () =>
      new Proxy(configurations, {
        get: (target, prop: string | symbol) => {
          if (typeof prop === 'string' && !(prop in target)) {
            // Side-effect on first read: schedule a hydrate.
            queueMicrotask(() => ensureLoaded(prop));
            return [];
          }
          return Reflect.get(target, prop);
        },
        ownKeys: (target) => Reflect.ownKeys(target),
        getOwnPropertyDescriptor: (target, prop) =>
          Reflect.getOwnPropertyDescriptor(target, prop),
      }),
    [configurations, ensureLoaded],
  );

  return {
    configurations: proxied,
    save,
    remove,
    replaceAll,
    clear,
  };
}

function stamp(configuration: ToolConfiguration<unknown>): ToolConfiguration<unknown> {
  return configuration.source === 'saved'
    ? configuration
    : { ...configuration, source: 'saved' };
}

function createLocalStorageAdapter(prefix: string): SavedConfigurationsStorage {
  const keyFor = (toolId: string) => `${prefix}${toolId}`;
  return {
    read(toolId) {
      if (typeof window === 'undefined') return [];
      try {
        const raw = window.localStorage.getItem(keyFor(toolId));
        if (raw === null) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as ToolConfiguration<unknown>[]) : [];
      } catch {
        return [];
      }
    },
    write(toolId, configurations) {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(
          keyFor(toolId),
          JSON.stringify(configurations),
        );
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn(
            `[shell-system] useSavedToolConfigurations: failed to write '${keyFor(toolId)}' — ${(err as Error)?.message ?? 'unknown'}`,
          );
        }
      }
    },
  };
}
