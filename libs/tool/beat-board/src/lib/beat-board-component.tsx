import { useCallback, useState } from 'react';
import {
  Panel,
  Toolbar,
  useVersionedStorage,
  useDialog,
  Dialog,
} from '@cosmos/shell-system';
import { KanbanBoard, useKanban } from '@cosmos/kanban-board';
import { BeatCard } from './beat-card';
import type { Beat, BeatBoardParams, BeatBoardState, BeatColumn } from './types';

const DEFAULT_COLUMNS: BeatColumn[] = [
  { id: 'outline', title: 'Outline', items: [] },
  { id: 'drafting', title: 'Drafting', items: [] },
  { id: 'revision', title: 'Revision', items: [] },
  { id: 'done', title: 'Done', items: [] },
];

const DEFAULT_STATE: BeatBoardState = {
  columns: DEFAULT_COLUMNS,
  nextBeatId: 1,
};

export function BeatBoardComponent({
  params,
}: {
  params?: BeatBoardParams;
}) {
  const instanceId = params?.instanceId ?? 'default';
  const storageKey = `cosmos.tool.beat-board.${instanceId}`;

  const [state, setState] = useVersionedStorage<BeatBoardState>(
    storageKey,
    DEFAULT_STATE,
    {
      currentVersion: 1,
      migrate: (legacy: unknown, _fromVersion: number) => {
        if (
          typeof legacy === 'object' &&
          legacy !== null &&
          'columns' in legacy &&
          Array.isArray((legacy as { columns: unknown }).columns)
        ) {
          const obj = legacy as Record<string, unknown>;
          const nextBeatId = typeof obj.nextBeatId === 'number' ? obj.nextBeatId : 1;
          return { columns: obj.columns, nextBeatId } as BeatBoardState;
        }
        return null;
      },
    },
  );

  const handleReorder = useCallback(
    (columnId: string, itemIds: string[]) => {
      setState((prev) => ({
        ...prev,
        columns: prev.columns.map((col) => {
          if (col.id !== columnId) return col;
          const map = new Map(col.items.map((i) => [i.id, i]));
          return { ...col, items: itemIds.map((id) => map.get(id)!).filter(Boolean) };
        }),
      }));
    },
    [setState],
  );

  const handleMove = useCallback(
    (itemId: string, from: string, to: string, index: number) => {
      setState((prev) => {
        let moved: Beat | undefined;
        const without = prev.columns.map((col) => {
          if (col.id !== from) return col;
          const item = col.items.find((i) => i.id === itemId);
          if (item) moved = item;
          return { ...col, items: col.items.filter((i) => i.id !== itemId) };
        });
        if (!moved) return prev;
        return {
          ...prev,
          columns: without.map((col) => {
            if (col.id !== to) return col;
            const items = [...col.items];
            items.splice(index, 0, { ...moved!, status: to as Beat['status'] });
            return { ...col, items };
          }),
        };
      });
    },
    [setState],
  );

  const addBeat = useCallback(
    (columnId: string) => {
      setState((prev) => {
        const beat: Beat = {
          id: `beat-${prev.nextBeatId}`,
          title: `Beat ${prev.nextBeatId}`,
          description: '',
          characters: [],
          status: columnId as Beat['status'],
          labels: [],
        };
        return {
          nextBeatId: prev.nextBeatId + 1,
          columns: prev.columns.map((col) => {
            if (col.id !== columnId) return col;
            return { ...col, items: [...col.items, beat] };
          }),
        };
      });
    },
    [setState],
  );

  const kanban = useKanban({
    columns: state.columns,
    onReorder: handleReorder,
    onMove: handleMove,
  });
  const handlers = kanban as typeof kanban & {
    _handleDragStart: (id: string) => void;
    _handleDrop: (itemId: string, from: string, to: string, index: number) => void;
    _handleDragEnd: () => void;
  };

  const dialog = useDialog();
  const [selectedBeat, setSelectedBeat] = useState<Beat | null>(null);

  const handleClickBeat = useCallback(
    (beat: Beat) => {
      setSelectedBeat(beat);
      dialog.show();
    },
    [dialog],
  );

  const updateBeat = useCallback(
    (beatId: string, patch: Partial<Beat>) => {
      setState((prev) => ({
        ...prev,
        columns: prev.columns.map((col) => ({
          ...col,
          items: col.items.map((item) =>
            item.id === beatId ? { ...item, ...patch } : item,
          ),
        })),
      }));
      setSelectedBeat((prev) => (prev && prev.id === beatId ? { ...prev, ...patch } : prev));
    },
    [setState],
  );

  return (
    <Panel>
      <Panel.Header title="Beat Board">
        <Toolbar>
          <Toolbar.Label>
            {state.columns.reduce((n, c) => n + c.items.length, 0)} beats
          </Toolbar.Label>
        </Toolbar>
      </Panel.Header>
      <Panel.Body>
        <div style={{ height: '100%', overflow: 'auto', padding: 8 }}>
          <KanbanBoard
            onItemDragStart={handlers._handleDragStart}
            onItemDrop={handlers._handleDrop}
            onItemDragEnd={handlers._handleDragEnd}
          >
            {kanban.columns.map((col) => (
              <KanbanBoard.Column key={col.id} columnId={col.id}>
                <KanbanBoard.ColumnHeader>
                  {col.title} ({col.items.length})
                  <button
                    onClick={() => addBeat(col.id)}
                    style={{
                      marginLeft: 'auto',
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      color: 'var(--shell-fg-muted-color)',
                      fontSize: 16,
                      lineHeight: 1,
                      padding: '0 4px',
                    }}
                    aria-label={`Add beat to ${col.title}`}
                  >
                    +
                  </button>
                </KanbanBoard.ColumnHeader>
                <KanbanBoard.ColumnBody>
                  {col.items.length === 0 ? (
                    <KanbanBoard.EmptyState>No beats yet</KanbanBoard.EmptyState>
                  ) : (
                    col.items.map((beat, i) => (
                      <KanbanBoard.Card
                        key={beat.id}
                        itemId={beat.id}
                        columnId={col.id}
                        index={i}
                      >
                        <BeatCard beat={beat} onClick={handleClickBeat} />
                      </KanbanBoard.Card>
                    ))
                  )}
                </KanbanBoard.ColumnBody>
              </KanbanBoard.Column>
            ))}
          </KanbanBoard>
        </div>

        {selectedBeat && dialog.open && (
          <BeatDetailDialog
            beat={selectedBeat}
            dialog={dialog}
            onUpdate={updateBeat}
          />
        )}
      </Panel.Body>
    </Panel>
  );
}

function BeatDetailDialog({
  beat,
  dialog,
  onUpdate,
}: {
  beat: Beat;
  dialog: ReturnType<typeof useDialog>;
  onUpdate: (beatId: string, patch: Partial<Beat>) => void;
}) {
  return (
    <Dialog
      {...dialog.getDialogProps()}
      backdropProps={dialog.getBackdropProps()}
      aria-label={`Edit beat: ${beat.title}`}
    >
      <h2 style={{ margin: '0 0 12px' }}>Edit Beat</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
          Title
          <input
            value={beat.title}
            onChange={(e) => onUpdate(beat.id, { title: e.target.value })}
            style={{
              padding: '4px 8px',
              border: '1px solid var(--shell-border-color)',
              borderRadius: 4,
              background: 'var(--shell-bg-1-color)',
              color: 'var(--shell-fg-color)',
            }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
          Description
          <textarea
            value={beat.description}
            onChange={(e) => onUpdate(beat.id, { description: e.target.value })}
            rows={3}
            style={{
              padding: '4px 8px',
              border: '1px solid var(--shell-border-color)',
              borderRadius: 4,
              background: 'var(--shell-bg-1-color)',
              color: 'var(--shell-fg-color)',
              resize: 'vertical',
            }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
          Scene
          <input
            value={beat.scene ?? ''}
            onChange={(e) => onUpdate(beat.id, { scene: e.target.value || undefined })}
            placeholder="Scene name"
            style={{
              padding: '4px 8px',
              border: '1px solid var(--shell-border-color)',
              borderRadius: 4,
              background: 'var(--shell-bg-1-color)',
              color: 'var(--shell-fg-color)',
            }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
          Characters (comma-separated)
          <input
            value={beat.characters.join(', ')}
            onChange={(e) =>
              onUpdate(beat.id, {
                characters: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="Elara, Kael, Maren"
            style={{
              padding: '4px 8px',
              border: '1px solid var(--shell-border-color)',
              borderRadius: 4,
              background: 'var(--shell-bg-1-color)',
              color: 'var(--shell-fg-color)',
            }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
          Location
          <input
            value={beat.location ?? ''}
            onChange={(e) => onUpdate(beat.id, { location: e.target.value || undefined })}
            placeholder="Location name"
            style={{
              padding: '4px 8px',
              border: '1px solid var(--shell-border-color)',
              borderRadius: 4,
              background: 'var(--shell-bg-1-color)',
              color: 'var(--shell-fg-color)',
            }}
          />
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
        <button onClick={dialog.hide}>Close</button>
      </div>
    </Dialog>
  );
}
