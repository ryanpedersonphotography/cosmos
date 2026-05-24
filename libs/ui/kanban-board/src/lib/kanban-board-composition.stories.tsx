import { useState, useCallback } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Card } from '@cosmos/card';
import { useDropSlot, useDragSource, DropIndicator } from '@cosmos/drop-slot';
import { DockSurface } from '@cosmos/shell-system';
import { KanbanBoard } from './kanban-board';
import { useKanban } from './use-kanban';
import type { KanbanColumnData } from './types';

interface Entity {
  id: string;
  name: string;
  kind: string;
}

interface BeatCard {
  id: string;
  title: string;
  scene: Entity | null;
  characters: Entity[];
  location: Entity | null;
}

const meta: Meta = {
  title: 'Legacy/UI/KanbanBoard Composition',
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
/*  Shared palette                                                     */
/* ------------------------------------------------------------------ */

const SCENES: Entity[] = [
  { id: 's1', name: 'The Arrival', kind: 'scene' },
  { id: 's2', name: 'The Duel', kind: 'scene' },
  { id: 's3', name: 'The Escape', kind: 'scene' },
];

const CHARACTERS: Entity[] = [
  { id: 'c1', name: 'Elara', kind: 'character' },
  { id: 'c2', name: 'Kael', kind: 'character' },
  { id: 'c3', name: 'Maren', kind: 'character' },
];

const LOCATIONS: Entity[] = [
  { id: 'l1', name: 'Sky Harbor', kind: 'location' },
  { id: 'l2', name: 'The Undercroft', kind: 'location' },
];

function DraggableEntity({ entity }: { entity: Entity }) {
  const { ref, isDragging } = useDragSource({ type: entity.kind, data: entity });
  return (
    <div ref={ref} style={{ opacity: isDragging ? 0.4 : 1, cursor: 'grab' }}>
      <Card size="sm" interactive>
        <Card.Header>
          <Card.Title>{entity.name}</Card.Title>
        </Card.Header>
        <Card.Description>{entity.kind}</Card.Description>
      </Card>
    </div>
  );
}

function EntityPalette({ entities, label }: { entities: Entity[]; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <strong style={{ fontSize: 12 }}>{label}</strong>
      {entities.map((e) => (
        <DraggableEntity key={e.id} entity={e} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Beat card with drop slots                                          */
/* ------------------------------------------------------------------ */

function BeatCardContent({
  beat,
  onUpdate,
}: {
  beat: BeatCard;
  onUpdate: (id: string, patch: Partial<BeatCard>) => void;
}) {
  const sceneSlot = useDropSlot<Entity>({
    accept: 'scene',
    cardinality: 'single',
    items: beat.scene ? [beat.scene] : [],
    onDrop: (item) => onUpdate(beat.id, { scene: item }),
    onReplace: (incoming) => onUpdate(beat.id, { scene: incoming }),
  });

  const characterSlot = useDropSlot<Entity>({
    accept: 'character',
    cardinality: 'multi',
    unique: true,
    items: beat.characters,
    getItemId: (e) => e.id,
    onDrop: (item) =>
      onUpdate(beat.id, { characters: [...beat.characters, item] }),
  });

  const locationSlot = useDropSlot<Entity>({
    accept: 'location',
    cardinality: 'single',
    items: beat.location ? [beat.location] : [],
    onDrop: (item) => onUpdate(beat.id, { location: item }),
    onReplace: (incoming) => onUpdate(beat.id, { location: incoming }),
  });

  return (
    <Card size="sm">
      <Card.Header>
        <Card.Title>{beat.title}</Card.Title>
      </Card.Header>
      <Card.Content>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <DropIndicator
            ref={sceneSlot.ref}
            isOver={sceneSlot.isOver}
            canDrop={sceneSlot.canDrop}
            isRejected={sceneSlot.isRejected}
            style={{ fontSize: 11, minHeight: 28, padding: 4 }}
          >
            {beat.scene ? `Scene: ${beat.scene.name}` : 'Drop scene'}
          </DropIndicator>
          <DropIndicator
            ref={characterSlot.ref}
            isOver={characterSlot.isOver}
            canDrop={characterSlot.canDrop}
            isRejected={characterSlot.isRejected}
            style={{ fontSize: 11, minHeight: 28, padding: 4 }}
          >
            {beat.characters.length > 0
              ? beat.characters.map((c) => c.name).join(', ')
              : 'Drop characters'}
          </DropIndicator>
          <DropIndicator
            ref={locationSlot.ref}
            isOver={locationSlot.isOver}
            canDrop={locationSlot.canDrop}
            isRejected={locationSlot.isRejected}
            style={{ fontSize: 11, minHeight: 28, padding: 4 }}
          >
            {beat.location ? `Location: ${beat.location.name}` : 'Drop location'}
          </DropIndicator>
        </div>
      </Card.Content>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Kanban wiring helpers                                              */
/* ------------------------------------------------------------------ */

function useKanbanState(initial: KanbanColumnData<BeatCard>[]) {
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
    (itemId: string, fromColumn: string, toColumn: string, index: number) => {
      setColumns((prev) => {
        let moved: BeatCard | undefined;
        const without = prev.map((col) => {
          if (col.id !== fromColumn) return col;
          const item = col.items.find((i) => i.id === itemId);
          if (item) moved = item;
          return { ...col, items: col.items.filter((i) => i.id !== itemId) };
        });
        if (!moved) return prev;
        return without.map((col) => {
          if (col.id !== toColumn) return col;
          const items = [...col.items];
          items.splice(index, 0, moved!);
          return { ...col, items };
        });
      });
    },
    [],
  );

  const updateBeat = useCallback((beatId: string, patch: Partial<BeatCard>) => {
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        items: col.items.map((item) =>
          item.id === beatId ? { ...item, ...patch } : item,
        ),
      })),
    );
  }, []);

  return { columns, setColumns, handleReorder, handleMove, updateBeat };
}

function KanbanWithBeats({
  columns,
  handleReorder,
  handleMove,
  updateBeat,
}: ReturnType<typeof useKanbanState>) {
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
              <KanbanBoard.EmptyState>Drop beats here</KanbanBoard.EmptyState>
            ) : (
              col.items.map((beat, i) => (
                <KanbanBoard.Card key={beat.id} itemId={beat.id} columnId={col.id} index={i}>
                  <BeatCardContent beat={beat} onUpdate={updateBeat} />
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
/*  Seed data                                                          */
/* ------------------------------------------------------------------ */

const INITIAL_BEATS: KanbanColumnData<BeatCard>[] = [
  {
    id: 'outline',
    title: 'Outline',
    items: [
      { id: 'b1', title: 'Opening Beat', scene: null, characters: [], location: null },
      { id: 'b2', title: 'Inciting Incident', scene: null, characters: [], location: null },
    ],
  },
  {
    id: 'drafting',
    title: 'Drafting',
    items: [
      { id: 'b3', title: 'Midpoint Twist', scene: null, characters: [], location: null },
    ],
  },
  {
    id: 'done',
    title: 'Done',
    items: [],
  },
];

/* ------------------------------------------------------------------ */
/*  Stories                                                            */
/* ------------------------------------------------------------------ */

function BeatBoardDemo() {
  const state = useKanbanState(INITIAL_BEATS);
  return (
    <div style={{ display: 'flex', gap: 24, minHeight: 400 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: 180, flexShrink: 0 }}>
        <EntityPalette entities={SCENES} label="Scenes" />
        <EntityPalette entities={CHARACTERS} label="Characters" />
        <EntityPalette entities={LOCATIONS} label="Locations" />
      </div>
      <KanbanWithBeats {...state} />
    </div>
  );
}

export const BeatBoardLayout: Story = {
  render: () => <BeatBoardDemo />,
};

function SceneDropDemo() {
  const state = useKanbanState(INITIAL_BEATS);
  return (
    <div style={{ display: 'flex', gap: 24, minHeight: 300 }}>
      <div style={{ width: 180, flexShrink: 0 }}>
        <EntityPalette entities={SCENES} label="Scenes (drag to cards)" />
      </div>
      <KanbanWithBeats {...state} />
    </div>
  );
}

export const DragSceneToCard: Story = {
  render: () => <SceneDropDemo />,
};

function CharacterDropDemo() {
  const state = useKanbanState(INITIAL_BEATS);
  return (
    <div style={{ display: 'flex', gap: 24, minHeight: 300 }}>
      <div style={{ width: 180, flexShrink: 0 }}>
        <EntityPalette entities={CHARACTERS} label="Characters (multi-unique)" />
      </div>
      <KanbanWithBeats {...state} />
    </div>
  );
}

export const DragCharacterToCard: Story = {
  render: () => <CharacterDropDemo />,
};

function LocationDropDemo() {
  const state = useKanbanState(INITIAL_BEATS);
  return (
    <div style={{ display: 'flex', gap: 24, minHeight: 300 }}>
      <div style={{ width: 180, flexShrink: 0 }}>
        <EntityPalette entities={LOCATIONS} label="Locations (single drop)" />
      </div>
      <KanbanWithBeats {...state} />
    </div>
  );
}

export const DragLocationToCard: Story = {
  render: () => <LocationDropDemo />,
};

export const FullInteraction: Story = {
  render: () => <BeatBoardDemo />,
  parameters: {
    docs: {
      description: {
        story:
          'Full composition: kanban card reordering + entity drops coexisting. ' +
          'Drag cards between columns AND drag entities from the palette into drop slots on cards.',
      },
    },
  },
};

function DockviewKanbanTool() {
  const state = useKanbanState(INITIAL_BEATS);
  return (
    <div style={{ padding: 12, height: '100%', overflow: 'auto', display: 'flex', gap: 16 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: 160, flexShrink: 0 }}>
        <EntityPalette entities={SCENES} label="Scenes" />
        <EntityPalette entities={CHARACTERS} label="Characters" />
      </div>
      <KanbanWithBeats {...state} />
    </div>
  );
}

function DockviewDemo() {
  return (
    <div style={{ height: 500, width: '100%' }}>
      <DockSurface
        tools={{
          'beat-board': DockviewKanbanTool,
        }}
        initialLayout={[
          { id: 'panel-1', toolId: 'beat-board', title: 'Beat Board' },
        ]}
      />
    </div>
  );
}

export const DockviewIntegration: Story = {
  render: () => <DockviewDemo />,
  parameters: {
    docs: {
      description: {
        story:
          'Kanban board rendered inside a DockSurface panel. ' +
          'Validates that PDND drag-and-drop does not conflict with Dockview HTML5 DnD.',
      },
    },
  },
};
