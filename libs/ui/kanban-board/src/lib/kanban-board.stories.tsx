import { useState, useCallback } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { Card } from '@cosmos/card';
import { KanbanBoard } from './kanban-board';
import { useKanban } from './use-kanban';
import type { KanbanColumnData } from './types';
import { defaultColumns, emptyColumns, manyColumns } from './kanban-board.fixtures';

interface Task { id: string; title: string; description?: string; }

function KanbanDemo({ initialColumns }: { initialColumns: KanbanColumnData<Task>[] }) {
  const [columns, setColumns] = useState(initialColumns);
  const handleReorder = useCallback((columnId: string, itemIds: string[]) => {
    setColumns((prev) => prev.map((col) => {
      if (col.id !== columnId) return col;
      const itemMap = new Map(col.items.map((item) => [item.id, item]));
      return { ...col, items: itemIds.map((id) => itemMap.get(id)!).filter(Boolean) };
    }));
  }, []);
  const handleMove = useCallback((itemId: string, from: string, to: string, index: number) => {
    setColumns((prev) => {
      let item: Task | undefined;
      const next = prev.map((col) => {
        if (col.id === from) { const items = col.items.filter((i) => { if (i.id === itemId) { item = i; return false; } return true; }); return { ...col, items }; }
        return col;
      });
      if (!item) return prev;
      return next.map((col) => { if (col.id === to) { const items = [...col.items]; items.splice(index, 0, item!); return { ...col, items }; } return col; });
    });
  }, []);
  const kanban = useKanban({ columns, onReorder: handleReorder, onMove: handleMove });
  return (
    <KanbanBoard data-testid="kanban-board" onItemDragStart={() => {}} onItemDrop={(id, from, to, idx) => handleMove(id, from, to, idx)} onItemDragEnd={() => {}}>
      {kanban.columns.map((col) => (
        <KanbanBoard.Column key={col.id} columnId={col.id} data-testid={`column-${col.id}`}>
          <KanbanBoard.ColumnHeader data-testid={`header-${col.id}`}>{col.title} ({col.items.length})</KanbanBoard.ColumnHeader>
          {col.items.length === 0 && <KanbanBoard.EmptyState data-testid={`empty-${col.id}`}>No items</KanbanBoard.EmptyState>}
          {col.items.map((item, i) => (
            <KanbanBoard.Card key={item.id} itemId={item.id} columnId={col.id} index={i} data-testid={`card-${item.id}`}>
              <Card size="sm"><Card.Header><Card.Title>{item.title}</Card.Title></Card.Header>{item.description && <Card.Description>{item.description}</Card.Description>}</Card>
            </KanbanBoard.Card>
          ))}
        </KanbanBoard.Column>
      ))}
    </KanbanBoard>
  );
}

const meta: Meta<typeof KanbanBoard> = {
  title: 'Tools vNext/KanbanBoard',
  component: KanbanBoard,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'tool' as const },
    docs: { description: { component: 'Drag-and-drop kanban board wrapping @atlaskit/pragmatic-drag-and-drop. Compound component with Column, ColumnHeader, Card, and EmptyState.' } },
  },
};
export default meta;
type Story = StoryObj<typeof KanbanBoard>;

/** @summary default board with 3 columns */
export const Default: Story = {
  render: () => <KanbanDemo initialColumns={defaultColumns} />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="header-todo"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="header-done"]')).not.toBeNull();
  },
  parameters: { docs: { description: { story: '3-column board (To Do, In Progress, Done) with sample tasks. Drag cards between columns.' } } },
};

/** @summary empty board with drop targets */
export const EmptyBoard: Story = {
  render: () => <KanbanDemo initialColumns={emptyColumns} />,
  parameters: { docs: { description: { story: 'Empty columns with no cards. Shows empty state placeholders and drop targets.' } } },
};

/** @summary 5 columns with many cards */
export const ManyColumns: Story = {
  render: () => <KanbanDemo initialColumns={manyColumns} />,
  parameters: { docs: { description: { story: '5 columns including a 10-card backlog. Tests horizontal scroll and dense layouts.' } } },
};

/** @summary themed kanban board */
export const Themed: Story = {
  render: () => <KanbanDemo initialColumns={defaultColumns} />,
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: { docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify token bridge on columns, cards, and drag indicators.' } } },
};
