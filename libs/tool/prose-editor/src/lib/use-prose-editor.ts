import { useCallback, useRef, useEffect } from 'react';
import { useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import type { JSONContent, Extensions } from '@tiptap/core';
import { useVersionedStorage } from '@cosmos/shell-system';
import { WordCount, type WordCountStorage } from './extensions';
import type { ProseEditorState } from './types';

const DEFAULT_STATE: ProseEditorState = {
  title: 'Untitled',
  content: { type: 'doc', content: [{ type: 'paragraph' }] },
  wordCount: 0,
};

export interface UseProseEditorOptions {
  storageKey: string;
  initialTitle?: string;
  placeholder?: string;
  additionalExtensions?: Extensions;
}

export interface UseProseEditorResult {
  editor: Editor | null;
  title: string;
  setTitle: (title: string) => void;
  wordCount: number;
  charCount: number;
}

export function useProseEditor(options: UseProseEditorOptions): UseProseEditorResult {
  const {
    storageKey,
    initialTitle = 'Untitled',
    placeholder = 'Start writing...',
    additionalExtensions = [],
  } = options;

  const [state, setState] = useVersionedStorage<ProseEditorState>(
    storageKey,
    { ...DEFAULT_STATE, title: initialTitle },
    {
      currentVersion: 1,
      migrate: (legacy: unknown, _fromVersion: number) => {
        if (
          typeof legacy === 'object' &&
          legacy !== null &&
          'content' in legacy &&
          typeof (legacy as Record<string, unknown>).content === 'object'
        ) {
          const obj = legacy as Record<string, unknown>;
          return {
            title: typeof obj.title === 'string' ? obj.title : 'Untitled',
            content: obj.content as JSONContent,
            wordCount: typeof obj.wordCount === 'number' ? obj.wordCount : 0,
          };
        }
        return null;
      },
    },
  );

  const stateRef = useRef(state);
  stateRef.current = state;
  const setStateRef = useRef(setState);
  setStateRef.current = setState;

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder }),
      WordCount,
      ...additionalExtensions,
    ],
    content: state.content,
    onUpdate: ({ editor: ed }) => {
      const json = ed.getJSON();
      const wc = ((ed.storage as unknown as Record<string, unknown>).wordCount as WordCountStorage | undefined)?.words ?? 0;
      setStateRef.current((prev) => ({
        ...prev,
        content: json,
        wordCount: wc,
      }));
    },
  });

  const wordStorage = (editor?.storage as unknown as Record<string, unknown> | undefined)?.wordCount as WordCountStorage | undefined;

  const setTitle = useCallback(
    (title: string) => {
      setState((prev) => ({ ...prev, title }));
    },
    [setState],
  );

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const stored = stateRef.current.content;
    const current = editor.getJSON();
    if (JSON.stringify(stored) !== JSON.stringify(current)) {
      editor.commands.setContent(stored, { emitUpdate: false });
    }
  }, [editor]);

  return {
    editor,
    title: state.title,
    setTitle,
    wordCount: wordStorage?.words ?? state.wordCount,
    charCount: wordStorage?.characters ?? 0,
  };
}
