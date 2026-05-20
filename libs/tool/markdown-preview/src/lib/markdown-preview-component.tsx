import { useCallback } from 'react';
import Markdown from 'react-markdown';
import { Panel, SplitSurface, useVersionedStorage } from '@cosmos/shell-system';
import type { MarkdownPreviewParams } from './types';

interface MarkdownPreviewState {
  source: string;
}

const DEFAULT_STATE: MarkdownPreviewState = { source: '' };

export function MarkdownPreviewComponent({
  params,
}: {
  params?: MarkdownPreviewParams;
}) {
  const instanceId = params?.instanceId ?? 'default';
  const storageKey = `cosmos.tool.markdown-preview.${instanceId}`;
  const initialSource = params?.initialSource ?? '';

  const [state, setState] = useVersionedStorage<MarkdownPreviewState>(
    storageKey,
    { source: initialSource || DEFAULT_STATE.source },
    {
      currentVersion: 1,
      migrate: (legacy: unknown, _fromVersion: number) => {
        if (
          typeof legacy === 'object' &&
          legacy !== null &&
          'source' in legacy &&
          typeof (legacy as { source: unknown }).source === 'string'
        ) {
          return legacy as MarkdownPreviewState;
        }
        return null;
      },
    },
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setState((prev) => ({ ...prev, source: e.target.value }));
    },
    [setState],
  );

  return (
    <Panel>
      <Panel.Header title="Markdown Preview" />
      <Panel.Body flush noScroll>
        <SplitSurface orientation="horizontal" style={{ height: '100%' }}>
          <SplitSurface.Pane id="editor" defaultSize={50} minSize={20}>
            <textarea
              data-testid="markdown-preview-textarea"
              value={state.source}
              onChange={handleChange}
              placeholder="Type markdown here..."
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                outline: 'none',
                resize: 'none',
                background: 'transparent',
                color: 'var(--shell-text-1-color)',
                fontFamily: 'var(--shell-font-mono, monospace)',
                padding: 'var(--shell-space-sm, 8px)',
                boxSizing: 'border-box',
              }}
            />
          </SplitSurface.Pane>
          <SplitSurface.Pane id="preview" defaultSize={50} minSize={20}>
            <div
              data-testid="markdown-preview-output"
              style={{
                width: '100%',
                height: '100%',
                overflow: 'auto',
                padding: 'var(--shell-space-sm, 8px)',
                boxSizing: 'border-box',
                color: 'var(--shell-text-1-color)',
                fontFamily: 'var(--shell-font-sans, sans-serif)',
              }}
            >
              <Markdown>{state.source}</Markdown>
            </div>
          </SplitSurface.Pane>
        </SplitSurface>
      </Panel.Body>
    </Panel>
  );
}
