import { render, screen } from '@testing-library/react';
import { KanbanBoard } from './kanban-board';

describe('KanbanBoard', () => {
  it('renders with shell-kanban-board class', () => {
    render(<KanbanBoard data-testid="board" />);
    expect(screen.getByTestId('board').className).toContain('shell-kanban-board');
  });

  it('renders columns with shell-kanban-column class', () => {
    render(
      <KanbanBoard>
        <KanbanBoard.Column columnId="col-1" data-testid="col" />
      </KanbanBoard>,
    );
    expect(screen.getByTestId('col').className).toContain('shell-kanban-column');
    expect(screen.getByTestId('col').dataset.columnId).toBe('col-1');
  });

  it('renders column header', () => {
    render(
      <KanbanBoard>
        <KanbanBoard.Column columnId="col-1">
          <KanbanBoard.ColumnHeader data-testid="header">To Do</KanbanBoard.ColumnHeader>
        </KanbanBoard.Column>
      </KanbanBoard>,
    );
    expect(screen.getByTestId('header').className).toContain('shell-kanban-column-header');
    expect(screen.getByTestId('header').textContent).toBe('To Do');
  });

  it('renders cards with data-item-id', () => {
    render(
      <KanbanBoard>
        <KanbanBoard.Column columnId="col-1">
          <KanbanBoard.ColumnBody>
            <KanbanBoard.Card itemId="card-1" columnId="col-1" index={0} data-testid="card">
              Card content
            </KanbanBoard.Card>
          </KanbanBoard.ColumnBody>
        </KanbanBoard.Column>
      </KanbanBoard>,
    );
    const card = screen.getByTestId('card');
    expect(card.className).toContain('shell-kanban-card');
    expect(card.dataset.itemId).toBe('card-1');
  });

  it('renders empty state', () => {
    render(
      <KanbanBoard>
        <KanbanBoard.Column columnId="col-1">
          <KanbanBoard.ColumnBody>
            <KanbanBoard.EmptyState data-testid="empty">No cards</KanbanBoard.EmptyState>
          </KanbanBoard.ColumnBody>
        </KanbanBoard.Column>
      </KanbanBoard>,
    );
    expect(screen.getByTestId('empty').className).toContain('shell-kanban-empty-state');
    expect(screen.getByTestId('empty').textContent).toBe('No cards');
  });

  it('merges className on board root', () => {
    render(<KanbanBoard data-testid="board" className="custom" />);
    const el = screen.getByTestId('board');
    expect(el.className).toContain('shell-kanban-board');
    expect(el.className).toContain('custom');
  });
});
