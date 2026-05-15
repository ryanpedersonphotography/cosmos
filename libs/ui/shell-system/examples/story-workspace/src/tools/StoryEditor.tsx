import { useEffect, useState } from 'react';
import './StoryEditor.css';

interface StoryEditorParams {
  /** Story id used as the localStorage key — different stories get different drafts. */
  storyId?: string;
  /** Initial title; defaults to "Untitled". */
  title?: string;
  /** Whether to enable spell check on the textarea. */
  spellCheck?: boolean;
}

const STORAGE_PREFIX = 'story-workspace.draft.';

interface StoredDraft {
  title?: unknown;
  body?: unknown;
}

function isStoredDraft(value: unknown): value is StoredDraft {
  return typeof value === 'object' && value !== null;
}

/**
 * StoryEditor — a minimalist textarea-based prose editor with per-story
 * localStorage persistence. Zero shell-system imports; the tool only
 * knows about its `params` shape.
 */
export function StoryEditor({ params }: { params?: StoryEditorParams }) {
  const storyId = params?.storyId ?? 'untitled';
  const initialTitle = params?.title ?? 'Untitled';

  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState('');

  useEffect(() => {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${storyId}`);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!isStoredDraft(parsed)) return;
      if (typeof parsed.title === 'string') setTitle(parsed.title);
      if (typeof parsed.body === 'string') setBody(parsed.body);
    } catch {
      // Corrupted draft — start fresh.
    }
  }, [storyId]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      window.localStorage.setItem(`${STORAGE_PREFIX}${storyId}`, JSON.stringify({ title, body }));
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [storyId, title, body]);

  const wordCount = body.trim() === '' ? 0 : body.trim().split(/\s+/).length;

  return (
    <div className="story-editor">
      <input
        className="story-editor-title"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
        }}
        aria-label="Story title"
        spellCheck={params?.spellCheck ?? true}
      />
      <textarea
        className="story-editor-body"
        value={body}
        placeholder="Start typing your story…"
        onChange={(e) => {
          setBody(e.target.value);
        }}
        aria-label="Story body"
        spellCheck={params?.spellCheck ?? true}
      />
      <footer className="story-editor-meta">
        <span>{wordCount} words</span>
        <span>story: {storyId}</span>
      </footer>
    </div>
  );
}
