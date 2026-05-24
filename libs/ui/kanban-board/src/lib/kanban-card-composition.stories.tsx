import { useState, useCallback, useRef } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Card } from '@cosmos/card';
import { useDialog, Dialog, useTooltip, Tooltip } from '@cosmos/shell-system';
import { KanbanBoard } from './kanban-board';
import { useKanban } from './use-kanban';
import type { KanbanColumnData } from './types';

const meta: Meta = {
  title: 'Legacy/UI/KanbanBoard Card Composition',
  tags: ['legacy', '!manifest', '!test', '!autodocs'],
  parameters: {
    cosmos: {
      status: 'legacy' as const,
      note: 'Legacy implementation kept for migration comparison. Do not use for new work.',
    },
  },
};
export default meta;
type Story = StoryObj;

/* ------------------------------------------------------------------ */
/*  Domain types                                                       */
/* ------------------------------------------------------------------ */

interface Beat {
  id: string;
  title: string;
  description: string;
  scene?: string;
  characters: string[];
  location?: string;
  dueDate?: string;
  labels: string[];
  coverUrl?: string;
}

/* ------------------------------------------------------------------ */
/*  Kanban state helper                                                */
/* ------------------------------------------------------------------ */

function useBeatKanban(initial: KanbanColumnData<Beat>[]) {
  const [columns, setColumns] = useState(initial);

  const handleReorder = useCallback((columnId: string, itemIds: string[]) => {
    setColumns((prev) =>
      prev.map((col) => {
        if (col.id !== columnId) return col;
        const map = new Map(col.items.map((i) => [i.id, i]));
        return { ...col, items: itemIds.map((id) => map.get(id)!).filter(Boolean) };
      }),
    );
  }, []);

  const handleMove = useCallback(
    (itemId: string, from: string, to: string, index: number) => {
      setColumns((prev) => {
        let moved: Beat | undefined;
        const without = prev.map((col) => {
          if (col.id !== from) return col;
          const item = col.items.find((i) => i.id === itemId);
          if (item) moved = item;
          return { ...col, items: col.items.filter((i) => i.id !== itemId) };
        });
        if (!moved) return prev;
        return without.map((col) => {
          if (col.id !== to) return col;
          const items = [...col.items];
          items.splice(index, 0, moved!);
          return { ...col, items };
        });
      });
    },
    [],
  );

  const duplicateBeat = useCallback((beatId: string) => {
    setColumns((prev) =>
      prev.map((col) => {
        const beat = col.items.find((i) => i.id === beatId);
        if (!beat) return col;
        const copy: Beat = {
          ...beat,
          id: `${beat.id}-copy-${Date.now()}`,
          title: `${beat.title} (copy)`,
        };
        const idx = col.items.findIndex((i) => i.id === beatId);
        const items = [...col.items];
        items.splice(idx + 1, 0, copy);
        return { ...col, items };
      }),
    );
  }, []);

  const archiveBeat = useCallback((beatId: string) => {
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        items: col.items.filter((i) => i.id !== beatId),
      })),
    );
  }, []);

  const moveBeatToColumn = useCallback((beatId: string, targetColumnId: string) => {
    setColumns((prev) => {
      let moved: Beat | undefined;
      const without = prev.map((col) => {
        const item = col.items.find((i) => i.id === beatId);
        if (item) moved = item;
        return { ...col, items: col.items.filter((i) => i.id !== beatId) };
      });
      if (!moved) return prev;
      return without.map((col) => {
        if (col.id !== targetColumnId) return col;
        return { ...col, items: [...col.items, moved!] };
      });
    });
  }, []);

  return { columns, handleReorder, handleMove, duplicateBeat, archiveBeat, moveBeatToColumn };
}

/* ------------------------------------------------------------------ */
/*  Seed data                                                          */
/* ------------------------------------------------------------------ */

const SEED: KanbanColumnData<Beat>[] = [
  {
    id: 'outline',
    title: 'Outline',
    items: [
      {
        id: 'b1',
        title: 'Opening Beat',
        description: 'Elara arrives at Sky Harbor, sees the broken spire for the first time.',
        scene: 'The Arrival',
        characters: ['Elara', 'Maren'],
        location: 'Sky Harbor',
        labels: ['act-1', 'worldbuilding'],
        dueDate: '2026-06-01',
      },
      {
        id: 'b2',
        title: 'Inciting Incident',
        description: 'The aether conduit fails. Kael challenges Elara to a duel of channeling.',
        scene: 'The Duel',
        characters: ['Elara', 'Kael'],
        location: 'The Undercroft',
        labels: ['act-1', 'conflict'],
      },
    ],
  },
  {
    id: 'drafting',
    title: 'Drafting',
    items: [
      {
        id: 'b3',
        title: 'Midpoint Twist',
        description: 'Elara discovers the spire was sabotaged from inside the council.',
        characters: ['Elara'],
        labels: ['act-2', 'reveal'],
        coverUrl: 'https://picsum.photos/seed/spire/400/200',
      },
    ],
  },
  {
    id: 'revision',
    title: 'Revision',
    items: [
      {
        id: 'b4',
        title: 'Climax Draft',
        description: 'Final confrontation at the aether core. Elara channels through the broken conduit.',
        scene: 'The Reckoning',
        characters: ['Elara', 'Kael', 'Maren'],
        location: 'Aether Core',
        labels: ['act-3', 'climax'],
        dueDate: '2026-07-15',
      },
    ],
  },
  {
    id: 'done',
    title: 'Done',
    items: [],
  },
];

/* ------------------------------------------------------------------ */
/*  Label badge with tooltip                                           */
/* ------------------------------------------------------------------ */

const LABEL_COLORS: Record<string, string> = {
  'act-1': 'hsl(var(--shell-accent) / 0.15)',
  'act-2': 'hsl(var(--shell-accent) / 0.10)',
  'act-3': 'hsl(var(--shell-accent) / 0.20)',
  worldbuilding: 'var(--shell-bg-3-color)',
  conflict: 'var(--shell-bg-4-color)',
  reveal: 'var(--shell-bg-3-color)',
  climax: 'var(--shell-bg-4-color)',
};

const LABEL_DESCRIPTIONS: Record<string, string> = {
  'act-1': 'Act I — Setup and introduction',
  'act-2': 'Act II — Rising action and complications',
  'act-3': 'Act III — Climax and resolution',
  worldbuilding: 'Establishes world rules, geography, or lore',
  conflict: 'Central conflict or interpersonal tension',
  reveal: 'Information reveal that changes the stakes',
  climax: 'Climactic story moment',
};

function LabelBadge({ label }: { label: string }) {
  const tooltip = useTooltip({ placement: 'top' });
  const description = LABEL_DESCRIPTIONS[label] ?? label;
  return (
    <>
      <span
        {...tooltip.getTriggerProps()}
        style={{
          display: 'inline-block',
          padding: '1px 6px',
          borderRadius: 3,
          fontSize: 10,
          fontWeight: 500,
          background: LABEL_COLORS[label] ?? 'var(--shell-bg-2-color)',
          color: 'var(--shell-fg-color)',
        }}
      >
        {label}
      </span>
      {tooltip.open && <Tooltip {...tooltip.getTooltipProps()}>{description}</Tooltip>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Rich beat card                                                     */
/* ------------------------------------------------------------------ */

function RichBeatCard({
  beat,
  onContextAction,
  onClickDetail,
}: {
  beat: Beat;
  onContextAction?: (action: string, beatId: string) => void;
  onClickDetail?: (beat: Beat) => void;
}) {
  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      if (!onContextAction) return;
      e.preventDefault();
      const action = prompt('Action: duplicate / archive / move-done');
      if (action) onContextAction(action, beat.id);
    },
    [onContextAction, beat.id],
  );

  return (
    <Card
      size="sm"
      interactive
      onClick={() => onClickDetail?.(beat)}
      onContextMenu={handleContextMenu}
      style={{ cursor: 'pointer' }}
    >
      {beat.coverUrl && <Card.Cover src={beat.coverUrl} alt={beat.title} />}
      <Card.Header>
        <Card.Title>{beat.title}</Card.Title>
      </Card.Header>
      <Card.Description>{beat.description}</Card.Description>
      {beat.labels.length > 0 && (
        <Card.Content>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {beat.labels.map((l) => (
              <LabelBadge key={l} label={l} />
            ))}
          </div>
        </Card.Content>
      )}
      <Card.Footer>
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 11, color: 'var(--shell-fg-muted-color)' }}>
          <span>{beat.characters.join(', ') || 'No characters'}</span>
          {beat.dueDate && <span>{beat.dueDate}</span>}
        </div>
      </Card.Footer>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Detail dialog                                                      */
/* ------------------------------------------------------------------ */

function BeatDetailDialog({
  beat,
  dialog,
}: {
  beat: Beat | null;
  dialog: ReturnType<typeof useDialog>;
}) {
  if (!beat || !dialog.open) return null;
  return (
    <Dialog
      {...dialog.getDialogProps()}
      backdropProps={dialog.getBackdropProps()}
      aria-label={`Beat detail: ${beat.title}`}
    >
      <h2 style={{ margin: '0 0 12px' }}>{beat.title}</h2>
      <p style={{ margin: '0 0 16px', opacity: 0.7 }}>{beat.description}</p>
      <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '8px 12px', fontSize: 13 }}>
        {beat.scene && (
          <>
            <strong>Scene</strong>
            <span>{beat.scene}</span>
          </>
        )}
        <strong>Characters</strong>
        <span>{beat.characters.join(', ') || 'None'}</span>
        {beat.location && (
          <>
            <strong>Location</strong>
            <span>{beat.location}</span>
          </>
        )}
        {beat.dueDate && (
          <>
            <strong>Due</strong>
            <span>{beat.dueDate}</span>
          </>
        )}
        <strong>Labels</strong>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {beat.labels.map((l) => (
            <LabelBadge key={l} label={l} />
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
        <button onClick={dialog.hide}>Close</button>
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/*  Kanban renderer                                                    */
/* ------------------------------------------------------------------ */

function RichKanbanBoard({
  onContextAction,
  onClickBeat,
  showCovers,
}: {
  onContextAction?: (action: string, beatId: string) => void;
  onClickBeat?: (beat: Beat) => void;
  showCovers?: boolean;
}) {
  const seed = showCovers
    ? SEED
    : SEED.map((col) => ({
        ...col,
        items: col.items.map((b) => ({ ...b, coverUrl: undefined })),
      }));
  const { columns, handleReorder, handleMove } = useBeatKanban(seed);
  const kanban = useKanban({ columns, onReorder: handleReorder, onMove: handleMove });
  const handlers = kanban as typeof kanban & {
    _handleDragStart: (id: string) => void;
    _handleDrop: (itemId: string, from: string, to: string, index: number) => void;
    _handleDragEnd: () => void;
  };

  return (
    <KanbanBoard
      onItemDragStart={handlers._handleDragStart}
      onItemDrop={handlers._handleDrop}
      onItemDragEnd={handlers._handleDragEnd}
    >
      {kanban.columns.map((col) => (
        <KanbanBoard.Column key={col.id} columnId={col.id}>
          <KanbanBoard.ColumnHeader>
            {col.title} ({col.items.length})
          </KanbanBoard.ColumnHeader>
          <KanbanBoard.ColumnBody>
            {col.items.length === 0 ? (
              <KanbanBoard.EmptyState>No beats</KanbanBoard.EmptyState>
            ) : (
              col.items.map((beat, i) => (
                <KanbanBoard.Card key={beat.id} itemId={beat.id} columnId={col.id} index={i}>
                  <RichBeatCard
                    beat={beat}
                    onContextAction={onContextAction}
                    onClickDetail={onClickBeat}
                  />
                </KanbanBoard.Card>
              ))
            )}
          </KanbanBoard.ColumnBody>
        </KanbanBoard.Column>
      ))}
    </KanbanBoard>
  );
}

/* ------------------------------------------------------------------ */
/*  Stories                                                            */
/* ------------------------------------------------------------------ */

export const RichKanbanCards: Story = {
  render: () => <RichKanbanBoard />,
  parameters: {
    docs: {
      description: {
        story: 'Full Card composition inside KanbanBoard — header, description, label badges, character list, and due date footer.',
      },
    },
  },
};

export const CardWithCoverInKanban: Story = {
  render: () => <RichKanbanBoard showCovers />,
  parameters: {
    docs: {
      description: {
        story: 'Cards with cover images rendered inside kanban columns.',
      },
    },
  },
};

function ContextMenuDemo() {
  const [log, setLog] = useState<string[]>([]);
  const { columns, handleReorder, handleMove, duplicateBeat, archiveBeat, moveBeatToColumn } =
    useBeatKanban(SEED);
  const kanban = useKanban({ columns, onReorder: handleReorder, onMove: handleMove });
  const handlers = kanban as typeof kanban & {
    _handleDragStart: (id: string) => void;
    _handleDrop: (itemId: string, from: string, to: string, index: number) => void;
    _handleDragEnd: () => void;
  };

  const handleContextAction = useCallback(
    (action: string, beatId: string) => {
      setLog((prev) => [`${action} → ${beatId}`, ...prev.slice(0, 9)]);
      if (action === 'duplicate') duplicateBeat(beatId);
      else if (action === 'archive') archiveBeat(beatId);
      else if (action.startsWith('move-')) moveBeatToColumn(beatId, action.replace('move-', ''));
    },
    [duplicateBeat, archiveBeat, moveBeatToColumn],
  );

  return (
    <div>
      <p style={{ fontSize: 12, marginBottom: 12, color: 'var(--shell-fg-muted-color)' }}>
        Right-click a card and type: duplicate / archive / move-done
      </p>
      <KanbanBoard
        onItemDragStart={handlers._handleDragStart}
        onItemDrop={handlers._handleDrop}
        onItemDragEnd={handlers._handleDragEnd}
      >
        {kanban.columns.map((col) => (
          <KanbanBoard.Column key={col.id} columnId={col.id}>
            <KanbanBoard.ColumnHeader>
              {col.title} ({col.items.length})
            </KanbanBoard.ColumnHeader>
            <KanbanBoard.ColumnBody>
              {col.items.length === 0 ? (
                <KanbanBoard.EmptyState>No beats</KanbanBoard.EmptyState>
              ) : (
                col.items.map((beat, i) => (
                  <KanbanBoard.Card key={beat.id} itemId={beat.id} columnId={col.id} index={i}>
                    <RichBeatCard beat={beat} onContextAction={handleContextAction} />
                  </KanbanBoard.Card>
                ))
              )}
            </KanbanBoard.ColumnBody>
          </KanbanBoard.Column>
        ))}
      </KanbanBoard>
      {log.length > 0 && (
        <div style={{ marginTop: 16, fontSize: 11, fontFamily: 'monospace' }}>
          <strong>Action log:</strong>
          {log.map((entry, i) => (
            <div key={i}>{entry}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export const KanbanWithContextMenu: Story = {
  render: () => <ContextMenuDemo />,
  parameters: {
    docs: {
      description: {
        story: 'Right-click cards for context actions: Duplicate, Archive, Move to column.',
      },
    },
  },
};

function DetailDialogDemo() {
  const dialog = useDialog();
  const selectedBeatRef = useRef<Beat | null>(null);
  const [selectedBeat, setSelectedBeat] = useState<Beat | null>(null);

  const handleClickBeat = useCallback(
    (beat: Beat) => {
      selectedBeatRef.current = beat;
      setSelectedBeat(beat);
      dialog.show();
    },
    [dialog],
  );

  return (
    <>
      <p style={{ fontSize: 12, marginBottom: 12, color: 'var(--shell-fg-muted-color)' }}>
        Click a card to open the detail dialog.
      </p>
      <RichKanbanBoard onClickBeat={handleClickBeat} />
      <BeatDetailDialog beat={selectedBeat} dialog={dialog} />
    </>
  );
}

export const KanbanWithDetailDialog: Story = {
  render: () => <DetailDialogDemo />,
  parameters: {
    docs: {
      description: {
        story: 'Click a card to open a detail dialog showing all beat metadata. Uses useDialog from shell-system.',
      },
    },
  },
};

export const KanbanWithTooltips: Story = {
  render: () => <RichKanbanBoard />,
  parameters: {
    docs: {
      description: {
        story: 'Hover over label badges on cards to see tooltip descriptions. Each LabelBadge composes useTooltip from shell-system.',
      },
    },
  },
};
