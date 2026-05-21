import { useVersionedStorage, type SerializedDockLayout } from 'shell-system';

// Ported v1 → v2 migrator. The source-of-truth in
// `examples/story-workspace/src/use-story-layout.ts` is deleted in Phase 1.3
// — this copy carries the contract that `corruption-recovery.spec.ts` and
// `story-switcher.spec.ts` assert against.

export const storyLayoutKey = (storyId: string): string => `story.${storyId}.layout`;

export interface StoryLayoutV2 {
  layout: SerializedDockLayout;
  metadata: { createdAt: string };
}

function isV1Payload(value: unknown): value is SerializedDockLayout {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as { grid?: unknown; panels?: unknown };
  return typeof v.grid === 'object' && v.grid !== null && typeof v.panels === 'object';
}

export function migrateStoryLayout(legacy: unknown, fromVersion: number): StoryLayoutV2 | null {
  if (fromVersion === 1) {
    if (isV1Payload(legacy)) return { layout: legacy, metadata: { createdAt: 'unknown' } };
    return null;
  }
  return null;
}

export function useStoryLayout(
  storyId: string,
): [StoryLayoutV2 | null, (next: StoryLayoutV2) => void] {
  const [value, write] = useVersionedStorage<StoryLayoutV2 | null>(storyLayoutKey(storyId), null, {
    currentVersion: 2,
    migrate: migrateStoryLayout,
    onMigrationFailure: (key, fromVersion) => {
      if (process.env.NODE_ENV !== 'production')
        console.warn(
          `[e2e-app] useStoryLayout: discarded payload for '${key}' (fromVersion=${fromVersion.toString()}); falling back to fresh state.`,
        );
    },
  });
  return [value, write];
}
