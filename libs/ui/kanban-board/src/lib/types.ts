import type * as React from 'react';

export interface KanbanItem {
  id: string;
}

export interface KanbanColumnData<T extends KanbanItem> {
  id: string;
  title: string;
  items: T[];
}

export interface UseKanbanOptions<T extends KanbanItem> {
  columns: KanbanColumnData<T>[];
  onReorder?: (columnId: string, itemIds: string[]) => void;
  onMove?: (
    itemId: string,
    fromColumn: string,
    toColumn: string,
    index: number,
  ) => void;
}

export interface UseKanbanResult<T extends KanbanItem> {
  columns: KanbanColumnData<T>[];
  activeItemId: string | null;
  isDragging: boolean;
}

export interface KanbanBoardProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}

export interface KanbanColumnProps extends React.HTMLAttributes<HTMLDivElement> {
  columnId: string;
  ref?: React.Ref<HTMLDivElement>;
}

export interface KanbanColumnHeaderProps
  extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}

export interface KanbanCardProps extends React.HTMLAttributes<HTMLDivElement> {
  itemId: string;
  columnId: string;
  index: number;
  ref?: React.Ref<HTMLDivElement>;
}

export interface KanbanEmptyStateProps
  extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}
