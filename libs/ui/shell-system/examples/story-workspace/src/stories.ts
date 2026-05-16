/**
 * Phase 5c — story registry.
 *
 * The story-workspace example uses these three named stories to demonstrate
 * Phase 4's `useVersionedStorage` end-to-end. Each story carries its own
 * persisted dock layout under the key `story.${id}.layout` (see
 * `use-story-layout.ts`), so switching stories deserializes a different
 * layout snapshot and the workspace flows around it.
 *
 * The list intentionally matches the `STORIES` constant inside
 * `tools/StoryList.tsx` so the sidebar selection and the switcher in the
 * toolbar agree on the same id namespace. A real consumer would compute
 * this list dynamically from its data layer; here it is static for the
 * POC.
 */
export interface StoryRecord {
  /** Stable identifier used as the layout-storage key suffix. */
  id: string;
  /** Human-readable title rendered in the switcher. */
  title: string;
  /** One-line description used as the menu item's secondary text. */
  description?: string;
}

export const STORIES: readonly StoryRecord[] = [
  {
    id: 'lab-notebook',
    title: 'The Lab Notebook',
    description: 'Outline-heavy. Wide structure rail.',
  },
  {
    id: 'gilded-cage',
    title: 'Gilded Cage',
    description: 'Draft-mode. Minimal chrome.',
  },
  {
    id: 'undelivered',
    title: 'Undelivered',
    description: 'Brainstorm-leaning. Mind map first.',
  },
];

/** Build the localStorage key the Phase 4 versioned-storage primitive uses. */
export function storyLayoutKey(storyId: string): string {
  return `story.${storyId}.layout`;
}
