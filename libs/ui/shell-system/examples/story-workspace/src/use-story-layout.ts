import { useVersionedStorage, type SerializedDockLayout } from 'shell-system';

import { storyLayoutKey } from './stories';

/**
 * Phase 5c — per-story dock-layout persistence built on Phase 4's
 * `useVersionedStorage`. Each story id maps to its own localStorage key
 * (`story.${id}.layout`), so switching stories swaps the persisted
 * dockview snapshot and the user's per-story arrangement survives across
 * reloads.
 *
 * # Schema versioning (didactic v1 → v2 example)
 *
 * The on-disk shape is `{ version, data: StoryLayoutV2 }` where
 * `StoryLayoutV2` carries a `metadata.createdAt` ISO timestamp alongside
 * the dock layout snapshot. Earlier releases (v1) stored the snapshot
 * directly — a `data` field that held the `SerializedDockLayout` only.
 *
 * The migrator below is the canonical worked example of a one-step
 * shape change:
 *   - v0 (unversioned legacy) → discard. The pre-versioning POC never
 *     wrote per-story layouts under this key prefix, so any unversioned
 *     payload here is foreign and not safe to adopt.
 *   - v1 → wrap the bare dock snapshot in `{ layout, metadata }` and
 *     stamp a `metadata.createdAt` of `'unknown'` so the new field is
 *     present without lying about provenance.
 *   - v3+ (future) → discard. We deliberately do NOT forward-adopt;
 *     unknown future shapes should produce a fresh-state fallback so
 *     the user sees a deterministic start rather than a half-broken
 *     panel tree.
 *
 * The migration is pure (no DOM access, no side effects), so it is safe
 * to call eagerly during `useState`'s initializer — which is exactly
 * what `useVersionedStorage` does.
 */

/** Per-story dock-layout payload at the current schema version. */
export interface StoryLayoutV2 {
  /** The dockview-core serialized snapshot. Replayed via `<DockSurface layout>`. */
  layout: SerializedDockLayout;
  /** Schema-v2-only metadata. */
  metadata: {
    /**
     * ISO timestamp recorded the first time this layout shape was
     * written. `'unknown'` is used for layouts migrated up from v1
     * where we have no provenance.
     */
    createdAt: string;
  };
}

/**
 * Loose shape check for a v1 payload — v1 stored the bare
 * `SerializedDockLayout` (dockview-core's `{ grid, panels, activeGroup?
 * }`) directly under the envelope's `data` field, with no `metadata`
 * wrapper. The check is intentionally loose: the downstream
 * `<DockSurface layout={…}>` validates the snapshot during
 * `api.fromJSON`, so this only needs to discriminate v1 from arbitrary
 * garbage.
 */
function isV1Payload(value: unknown): value is SerializedDockLayout {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as { grid?: unknown; panels?: unknown };
  return typeof v.grid === 'object' && v.grid !== null && typeof v.panels === 'object';
}

/**
 * Pure migrator. Exported for unit-test reach if a future
 * `tests/use-story-layout.test.ts` lands; today only the hook below
 * consumes it.
 */
export function migrateStoryLayout(legacy: unknown, fromVersion: number): StoryLayoutV2 | null {
  if (fromVersion === 1) {
    // v1 stored the SerializedDockLayout directly under `data`. Wrap
    // it in the v2 `{ layout, metadata }` envelope and stamp
    // `'unknown'` for provenance.
    if (isV1Payload(legacy)) {
      return {
        layout: legacy,
        metadata: { createdAt: 'unknown' },
      };
    }
    return null;
  }
  // v0 (unversioned legacy) — no prior writer existed for this key
  // prefix, so any unversioned data is foreign. v3+ — future shape we
  // can't read. Both paths discard so the user sees a fresh state.
  return null;
}

/**
 * `useStoryLayout(storyId)` — Phase 4 `useVersionedStorage` keyed by
 * `story.${storyId}.layout`. Returns `[layout, writeLayout]`.
 *
 * `layout` is `null` until the user has dragged/resized the dock at
 * least once for this story (the writer never publishes a fresh
 * fallback — that is the consumer's signal to fall back to a default
 * `initialLayout`). Pass `layout` to `<DockSurface layout={…}>` to
 * adopt the persisted snapshot, and wire `onLayoutChange` to the writer
 * to capture future deltas.
 *
 * `onMigrationFailure` is wired to a `console.warn` so a corrupt or
 * unknown payload surfaces in dev tools without crashing the app — the
 * Phase 5c corruption-recovery e2e drives this path.
 */
export function useStoryLayout(
  storyId: string,
): [StoryLayoutV2 | null, (next: StoryLayoutV2) => void] {
  const [value, write] = useVersionedStorage<StoryLayoutV2 | null>(storyLayoutKey(storyId), null, {
    currentVersion: 2,
    migrate: migrateStoryLayout,
    onMigrationFailure: (key, fromVersion) => {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          `[story-workspace] useStoryLayout: discarded payload for '${key}' (fromVersion=${fromVersion}); falling back to fresh state.`,
        );
      }
    },
  });
  return [value, write];
}
