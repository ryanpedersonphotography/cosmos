import { Panel, useVersionedStorage } from '@cosmos/shell-system';
import { useCallback } from 'react';
import type { NotesScratchpadParams } from './types';

interface ScratchpadState {
  text: string;
}

export function NotesScratchpadComponent({
  params,
}: {
  params?: NotesScratchpadParams;
}) {
  const instanceId = params?.instanceId ?? 'default';
  const storageKey = `cosmos.tool.notes-scratchpad.${instanceId}`;
  const initialText = params?.initialText ?? '';

  const [state, setState] = useVersionedStorage<ScratchpadState>(
    storageKey,
    { text: initialText },
    {
      currentVersion: 1,
      migrate: (legacy: unknown, _fromVersion: number) => {
        if (
          typeof legacy === 'object' &&
          legacy !== null &&
          'text' in legacy &&
          typeof (legacy as { text: unknown }).text === 'string'
        ) {
          return legacy as ScratchpadState;
        }
        return null;
      },
    },
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setState((prev) => ({ ...prev, text: e.target.value }));
    },
    [setState],
  );

  return (
    <Panel>
      <Panel.Header title="Notes" />
      <Panel.Body>
        <textarea
          data-testid="notes-scratchpad-textarea"
          value={state.text}
          onChange={handleChange}
          placeholder="Type here. State persists per panel instance."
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
      </Panel.Body>
    </Panel>
  );
}
