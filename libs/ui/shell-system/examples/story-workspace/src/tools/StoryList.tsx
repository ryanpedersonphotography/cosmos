import './StoryList.css';

interface StoryListParams {
  activeStoryId?: string;
  onSelect?: (id: string) => void;
}

// Static catalog of "stories" for the POC. A real app would load these.
const STORIES = [
  { id: 'lab-notebook', title: 'The Lab Notebook', words: 4_200 },
  { id: 'gilded-cage',  title: 'Gilded Cage',      words: 1_800 },
  { id: 'undelivered',  title: 'Undelivered',      words: 9_100 },
];

/**
 * StoryList — sidebar picker of available stories. The host uses this as
 * the navigation root: clicking a story sets the active story id, which
 * the host then feeds into every downstream tool's params.
 */
export function StoryList({ params }: { params?: StoryListParams }) {
  const active = params?.activeStoryId;
  const onSelect = params?.onSelect;
  return (
    <ul className="story-list" aria-label="Stories">
      {STORIES.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            className="story-list-item"
            data-active={s.id === active ? 'true' : undefined}
            onClick={() => onSelect?.(s.id)}
          >
            <span className="story-list-title">{s.title}</span>
            <span className="story-list-meta">{s.words.toLocaleString()} words</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
