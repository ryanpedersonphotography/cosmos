import { useEffect, useState } from 'react';
import './StoryList.css';

interface StoryListParams {
  activeStoryId?: string;
  onSelect?: (id: string) => void;
  /** Re-read word counts when this counter changes. Bumped by the host after a save tick. */
  refreshTick?: number;
}

interface StoryEntry {
  id: string;
  title: string;
}

const STORIES: StoryEntry[] = [
  { id: 'lab-notebook', title: 'The Lab Notebook' },
  { id: 'gilded-cage', title: 'Gilded Cage' },
  { id: 'undelivered', title: 'Undelivered' },
];

const DRAFT_PREFIX = 'story-workspace.draft.';

interface StoredDraft {
  body?: unknown;
}

function isStoredDraft(value: unknown): value is StoredDraft {
  return typeof value === 'object' && value !== null;
}

function readWordCount(storyId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(`${DRAFT_PREFIX}${storyId}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as unknown;
    const body = isStoredDraft(parsed) && typeof parsed.body === 'string' ? parsed.body : '';
    return body.trim() === '' ? 0 : body.trim().split(/\s+/).length;
  } catch {
    return 0;
  }
}

/**
 * StoryList — sidebar picker of available stories. Word counts are read
 * live from the same `story-workspace.draft.<id>` keys the `StoryEditor`
 * writes to, so a user typing in the editor sees the sidebar count update
 * once the host bumps `refreshTick`.
 */
export function StoryList({ params }: { params?: StoryListParams }) {
  const active = params?.activeStoryId;
  const onSelect = params?.onSelect;
  const refreshTick = params?.refreshTick ?? 0;

  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const next: Record<string, number> = {};
    for (const s of STORIES) next[s.id] = readWordCount(s.id);
    setCounts(next);
  }, [refreshTick]);

  return (
    <ul className="story-list" aria-label="Stories">
      {STORIES.map((s) => {
        const count = counts[s.id] ?? 0;
        return (
          <li key={s.id}>
            <button
              type="button"
              className="story-list-item"
              data-active={s.id === active ? 'true' : undefined}
              onClick={() => onSelect?.(s.id)}
            >
              <span className="story-list-title">{s.title}</span>
              <span className="story-list-meta">
                {count === 0 ? 'empty' : `${count.toLocaleString()} words`}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
