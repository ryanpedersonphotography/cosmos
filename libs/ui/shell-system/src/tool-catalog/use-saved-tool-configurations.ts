import * as React from 'react';
import type { SavedConfigurationsStorage, ToolConfiguration } from './types';

export interface UseSavedToolConfigurationsOptions {
  /**
   * Storage adapter. Defaults to a localStorage-backed implementation keyed
   * by `localStoragePrefix` + toolId.
   */
  storage?: SavedConfigurationsStorage;
  /** Prefix for default-storage keys. Defaults to `'shell-system.tool-config.'`. */
  localStoragePrefix?: string;
  /**
   * Tool ids to hydrate from storage on mount. The typical pattern is
   * `toolIds: registry.listTools().map((t) => t.id)` so every tool's
   * saved configurations are available the first time AddToolMenu renders.
   * Tools NOT in this list are still readable via `preload(toolId)`.
   */
  toolIds?: readonly string[];
}

export interface UseSavedToolConfigurationsResult {
  /** Saved configurations keyed by toolId (always tagged `source: 'saved'`). */
  configurations: Record<string, ToolConfiguration[]>;
  /** Persist a new (or replacement) configuration for a tool. */
  save: (toolId: string, configuration: ToolConfiguration) => void;
  /** Patch a single field of a configuration by (toolId, configId). */
  update: (toolId: string, configId: string, patch: Partial<ToolConfiguration>) => void;
  /** Remove a configuration by id. */
  remove: (toolId: string, configId: string) => void;
  /** Replace the full saved-config array for a tool. */
  replaceAll: (toolId: string, configurations: ToolConfiguration[]) => void;
  /** Wipe every saved configuration for every tool. */
  clear: () => void;
  /**
   * Hydrate a toolId's configurations from storage on demand. Safe to
   * call from inside an effect; returns the loaded array via state.
   */
  preload: (toolId: string) => void;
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
      createLocalStorageAdapter(options.localStoragePrefix ?? 'shell-system.tool-config.'),
    [options.storage, options.localStoragePrefix],
  );

  const [configurations, setConfigurations] = React.useState<Record<string, ToolConfiguration[]>>(
    {},
  );

  // Stable string key so the preload effect only re-runs when the actual
  // set of toolIds changes — not on every parent render.
  const toolIdsKey = (options.toolIds ?? []).join('|');

  const preload = React.useCallback(
    (toolId: string) => {
      const loaded = storage.read(toolId).map(stamp);
      setConfigurations((prev) => (toolId in prev ? prev : { ...prev, [toolId]: loaded }));
    },
    [storage],
  );

  // Preload all declared toolIds on mount + when the toolIds set changes.
  // No proxy / no in-render side effects: explicit, predictable hydration.
  React.useEffect(() => {
    if (!toolIdsKey) return;
    const initial: Record<string, ToolConfiguration[]> = {};
    for (const toolId of toolIdsKey.split('|')) {
      initial[toolId] = storage.read(toolId).map(stamp);
    }
    setConfigurations((prev) => ({ ...initial, ...prev }));
  }, [toolIdsKey, storage]);

  const save = React.useCallback(
    (toolId: string, configuration: ToolConfiguration) => {
      setConfigurations((prev) => {
        const list = prev[toolId] ?? storage.read(toolId).map(stamp);
        const stamped = stamp(configuration);
        const existing = list.findIndex((c) => c.id === stamped.id);
        const next =
          existing >= 0 ? list.map((c, i) => (i === existing ? stamped : c)) : [...list, stamped];
        storage.write(toolId, next);
        return { ...prev, [toolId]: next };
      });
    },
    [storage],
  );

  const update = React.useCallback(
    (toolId: string, configId: string, patch: Partial<ToolConfiguration>) => {
      setConfigurations((prev) => {
        const list = prev[toolId] ?? storage.read(toolId).map(stamp);
        const next = list.map((c) => (c.id === configId ? stamp({ ...c, ...patch, id: c.id }) : c));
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
    (toolId: string, next: ToolConfiguration[]) => {
      const stamped = next.map(stamp);
      storage.write(toolId, stamped);
      setConfigurations((prev) => ({ ...prev, [toolId]: stamped }));
    },
    [storage],
  );

  const clear = React.useCallback(() => {
    // Delegate to the storage adapter so untouched-but-on-disk entries are
    // wiped too — the in-memory map only knows about tools touched this
    // session, but the contract is "wipe every saved configuration."
    storage.clear();
    setConfigurations({});
  }, [storage]);

  return {
    configurations,
    save,
    update,
    remove,
    replaceAll,
    clear,
    preload,
  };
}

function stamp(configuration: ToolConfiguration): ToolConfiguration {
  return configuration.source === 'saved' ? configuration : { ...configuration, source: 'saved' };
}

function createLocalStorageAdapter(prefix: string): SavedConfigurationsStorage {
  const keyFor = (toolId: string) => `${prefix}${toolId}`;
  return {
    read(toolId) {
      if (typeof window === 'undefined') return [];
      try {
        const raw = window.localStorage.getItem(keyFor(toolId));
        if (raw === null) return [];
        const parsed = JSON.parse(raw) as unknown;
        return Array.isArray(parsed) ? (parsed as ToolConfiguration[]) : [];
      } catch {
        return [];
      }
    },
    write(toolId, configurations) {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(keyFor(toolId), JSON.stringify(configurations));
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          const message = err instanceof Error ? err.message : 'unknown';
          console.warn(
            `[shell-system] useSavedToolConfigurations: failed to write '${keyFor(toolId)}' — ${message}`,
          );
        }
      }
    },
    clear() {
      if (typeof window === 'undefined') return;
      try {
        // Collect first, then remove — `removeItem` shifts indices.
        const toRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const key = window.localStorage.key(i);
          if (key?.startsWith(prefix)) toRemove.push(key);
        }
        for (const key of toRemove) window.localStorage.removeItem(key);
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          const message = err instanceof Error ? err.message : 'unknown';
          console.warn(
            `[shell-system] useSavedToolConfigurations: failed to clear keys with prefix '${prefix}' — ${message}`,
          );
        }
      }
    },
  };
}
