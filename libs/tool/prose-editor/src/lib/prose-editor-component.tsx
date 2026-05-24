import { useState, useCallback, useMemo } from 'react';
import { EditorContent } from '@tiptap/react';
import { Panel, Toolbar } from '@cosmos/shell-system';
import { useProseEditor } from './use-prose-editor';
import { createSlashCommandExtension } from './extensions';
import { createSlashCommandRenderer } from './slash-command-popup';
import type { ProseEditorParams } from './types';
import './prose-editor.css';

export function ProseEditorComponent({
  params,
}: {
  params?: ProseEditorParams;
}) {
  const instanceId = params?.instanceId ?? 'default';
  const storageKey = `cosmos.tool.prose-editor.${instanceId}`;

  const additionalExtensions = useMemo(
    () => [createSlashCommandExtension(undefined, createSlashCommandRenderer())],
    [],
  );

  const { editor, title, setTitle, wordCount, charCount } = useProseEditor({
    storageKey,
    initialTitle: params?.documentTitle ?? 'Untitled',
    placeholder: 'Type / for commands, or start writing...',
    additionalExtensions,
  });

  const [isEditingTitle, setIsEditingTitle] = useState(false);

  const handleTitleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      setTitle(e.target.value || 'Untitled');
      setIsEditingTitle(false);
    },
    [setTitle],
  );

  const handleTitleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        setTitle((e.target as HTMLInputElement).value || 'Untitled');
        setIsEditingTitle(false);
        editor?.commands.focus();
      } else if (e.key === 'Escape') {
        setIsEditingTitle(false);
      }
    },
    [setTitle, editor],
  );

  return (
    <Panel>
      <Panel.Header
        title={title}
        actions={
          <Toolbar>
            <Toolbar.Label>
              {wordCount} words
            </Toolbar.Label>
          </Toolbar>
        }
      />
      <Panel.Body flush>
        <div className="prose-editor">
          <div className="prose-editor-title-row">
            {isEditingTitle ? (
              <input
                className="prose-editor-title-input"
                defaultValue={title}
                onBlur={handleTitleBlur}
                onKeyDown={handleTitleKeyDown}
                autoFocus
                aria-label="Document title"
              />
            ) : (
              <button
                className="prose-editor-title-display"
                onClick={() => setIsEditingTitle(true)}
                aria-label={`Edit title: ${title}`}
              >
                {title}
              </button>
            )}
          </div>
          <div className="prose-editor-content">
            <EditorContent editor={editor} />
          </div>
          <div className="prose-editor-status">
            {wordCount} words &middot; {charCount} characters
          </div>
        </div>
      </Panel.Body>
    </Panel>
  );
}
