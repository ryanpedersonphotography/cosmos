import { createContext, useEffect, useRef, useState, useCallback } from 'react';
import type * as React from 'react';
import { draggable, dropTargetForElements, monitorForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import { attachClosestEdge, extractClosestEdge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { autoScrollForElements } from '@atlaskit/pragmatic-drag-and-drop-auto-scroll/element';
import type {
  KanbanBoardProps,
  KanbanColumnProps,
  KanbanColumnHeaderProps,
  KanbanCardProps,
  KanbanEmptyStateProps,
} from './types';
import './kanban-board.css';

function cx(...values: (string | undefined | null | false)[]): string {
  return values.filter(Boolean).join(' ');
}

interface KanbanContextValue {
  onDragStart: (itemId: string) => void;
  onDrop: (itemId: string, fromCol: string, toCol: string, index: number) => void;
  onDragEnd: () => void;
  activeItemId: string | null;
}

const KanbanContext = createContext<KanbanContextValue | null>(null);

function KanbanBoardRoot({
  className,
  ref,
  children,
  ...props
}: KanbanBoardProps & {
  onItemDragStart?: (itemId: string) => void;
  onItemDrop?: (itemId: string, fromCol: string, toCol: string, index: number) => void;
  onItemDragEnd?: () => void;
}) {
  const {
    onItemDragStart,
    onItemDrop,
    onItemDragEnd,
    ...divProps
  } = props as typeof props & {
    onItemDragStart?: (itemId: string) => void;
    onItemDrop?: (itemId: string, fromCol: string, toCol: string, index: number) => void;
    onItemDragEnd?: () => void;
  };

  const callbacksRef = useRef({ onItemDragStart, onItemDrop, onItemDragEnd });
  callbacksRef.current = { onItemDragStart, onItemDrop, onItemDragEnd };

  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  useEffect(() => {
    return monitorForElements({
      canMonitor: ({ source }) => source.data.type === 'kanban-card',
      onDragStart: ({ source }) => {
        const id = source.data.itemId as string;
        setActiveItemId(id);
        callbacksRef.current.onItemDragStart?.(id);
      },
      onDrop: ({ source, location }) => {
        setActiveItemId(null);
        const targets = location.current.dropTargets;
        if (targets.length === 0) {
          callbacksRef.current.onItemDragEnd?.();
          return;
        }
        const itemId = source.data.itemId as string;
        const fromCol = source.data.columnId as string;

        const cardTarget = targets.find((t) => t.data.type === 'kanban-card');
        const columnTarget = targets.find((t) => t.data.type === 'kanban-column');

        if (cardTarget) {
          const toCol = cardTarget.data.columnId as string;
          const targetIndex = cardTarget.data.index as number;
          const edge = extractClosestEdge(cardTarget.data);
          const adjustedIndex = edge === 'bottom' ? targetIndex + 1 : targetIndex;
          callbacksRef.current.onItemDrop?.(itemId, fromCol, toCol, adjustedIndex);
        } else if (columnTarget) {
          const toCol = columnTarget.data.columnId as string;
          const itemCount = (columnTarget.data.itemCount as number) ?? 0;
          callbacksRef.current.onItemDrop?.(itemId, fromCol, toCol, itemCount);
        } else {
          callbacksRef.current.onItemDragEnd?.();
        }
      },
    });
  }, []);

  const ctxValue: KanbanContextValue = {
    onDragStart: useCallback((id: string) => callbacksRef.current.onItemDragStart?.(id), []),
    onDrop: useCallback(
      (itemId: string, from: string, to: string, index: number) =>
        callbacksRef.current.onItemDrop?.(itemId, from, to, index),
      [],
    ),
    onDragEnd: useCallback(() => callbacksRef.current.onItemDragEnd?.(), []),
    activeItemId,
  };

  return (
    <KanbanContext.Provider value={ctxValue}>
      <div ref={ref} className={cx('shell-kanban-board', className)} {...divProps}>
        {children}
      </div>
    </KanbanContext.Provider>
  );
}

function KanbanColumn({ columnId, className, ref: externalRef, children, ...props }: KanbanColumnProps) {
  const columnRef = useRef<HTMLDivElement | null>(null);
  const [isOver, setIsOver] = useState(false);

  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      columnRef.current = el;
      if (typeof externalRef === 'function') externalRef(el);
      else if (externalRef) (externalRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    },
    [externalRef],
  );

  useEffect(() => {
    const el = columnRef.current;
    if (!el) return;
    return dropTargetForElements({
      element: el,
      canDrop: ({ source }) => source.data.type === 'kanban-card',
      getData: () => ({
        type: 'kanban-column',
        columnId,
        itemCount: el.querySelectorAll('.shell-kanban-card').length,
      }),
      onDragEnter: () => setIsOver(true),
      onDragLeave: () => setIsOver(false),
      onDrop: () => setIsOver(false),
    });
  }, [columnId]);

  return (
    <div
      ref={setRef}
      data-column-id={columnId}
      data-over={isOver || undefined}
      className={cx('shell-kanban-column', className)}
      {...props}
    >
      {children}
    </div>
  );
}

function KanbanColumnBody({ children, className }: { children?: React.ReactNode; className?: string }) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    return autoScrollForElements({ element: el });
  }, []);

  return (
    <div ref={bodyRef} className={cx('shell-kanban-column-body', className)}>
      {children}
    </div>
  );
}

function KanbanColumnHeader({ className, ref, children, ...props }: KanbanColumnHeaderProps) {
  return (
    <div ref={ref} className={cx('shell-kanban-column-header', className)} {...props}>
      {children}
    </div>
  );
}

function KanbanCard({ itemId, columnId, index, className, ref: externalRef, children, ...props }: KanbanCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [closestEdge, setClosestEdge] = useState<string | null>(null);

  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      cardRef.current = el;
      if (typeof externalRef === 'function') externalRef(el);
      else if (externalRef) (externalRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    },
    [externalRef],
  );

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const cleanupDrag = draggable({
      element: el,
      getInitialData: () => ({
        type: 'kanban-card',
        itemId,
        columnId,
        index,
      }),
      onDragStart: () => setIsDragging(true),
      onDrop: () => setIsDragging(false),
    });

    const cleanupDrop = dropTargetForElements({
      element: el,
      canDrop: ({ source }) =>
        source.data.type === 'kanban-card' && source.data.itemId !== itemId,
      getData: ({ input, element }) => {
        const data = { type: 'kanban-card' as const, itemId, columnId, index };
        return attachClosestEdge(data, {
          element,
          input,
          allowedEdges: ['top', 'bottom'],
        });
      },
      onDragEnter: ({ self }) => setClosestEdge(extractClosestEdge(self.data)),
      onDrag: ({ self }) => setClosestEdge(extractClosestEdge(self.data)),
      onDragLeave: () => setClosestEdge(null),
      onDrop: () => setClosestEdge(null),
    });

    return () => {
      cleanupDrag();
      cleanupDrop();
    };
  }, [itemId, columnId, index]);

  return (
    <div
      ref={setRef}
      data-item-id={itemId}
      data-dragging={isDragging || undefined}
      data-closest-edge={closestEdge ?? undefined}
      className={cx('shell-kanban-card', className)}
      {...props}
    >
      {children}
    </div>
  );
}

function KanbanEmptyState({ className, ref, ...props }: KanbanEmptyStateProps) {
  return (
    <div ref={ref} className={cx('shell-kanban-empty-state', className)} {...props} />
  );
}

export {
  KanbanBoardRoot,
  KanbanColumn,
  KanbanColumnHeader,
  KanbanColumnBody,
  KanbanCard,
  KanbanEmptyState,
};

export const KanbanBoard = Object.assign(KanbanBoardRoot, {
  Column: KanbanColumn,
  ColumnHeader: KanbanColumnHeader,
  ColumnBody: KanbanColumnBody,
  Card: KanbanCard,
  EmptyState: KanbanEmptyState,
});
