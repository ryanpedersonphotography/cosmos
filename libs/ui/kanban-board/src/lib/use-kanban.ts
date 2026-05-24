import { useState, useRef, useCallback } from 'react';
import type { KanbanItem, UseKanbanOptions, UseKanbanResult } from './types';

export function useKanban<T extends KanbanItem>(
  options: UseKanbanOptions<T>,
): UseKanbanResult<T> {
  const { columns, onReorder, onMove } = options;
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const onReorderRef = useRef(onReorder);
  onReorderRef.current = onReorder;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const columnsRef = useRef(columns);
  columnsRef.current = columns;

  const handleDragStart = useCallback((itemId: string) => {
    setActiveItemId(itemId);
    setIsDragging(true);
  }, []);

  const handleDrop = useCallback(
    (
      itemId: string,
      fromColumnId: string,
      toColumnId: string,
      targetIndex: number,
    ) => {
      setActiveItemId(null);
      setIsDragging(false);

      if (fromColumnId === toColumnId) {
        const col = columnsRef.current.find((c) => c.id === fromColumnId);
        if (!col) return;
        const ids = col.items.map((item) => item.id);
        const fromIndex = ids.indexOf(itemId);
        if (fromIndex === -1) return;
        const reordered = [...ids];
        reordered.splice(fromIndex, 1);
        const adjustedTarget = targetIndex > fromIndex ? targetIndex - 1 : targetIndex;
        reordered.splice(adjustedTarget, 0, itemId);
        onReorderRef.current?.(fromColumnId, reordered);
      } else {
        onMoveRef.current?.(itemId, fromColumnId, toColumnId, targetIndex);
      }
    },
    [],
  );

  const handleDragEnd = useCallback(() => {
    setActiveItemId(null);
    setIsDragging(false);
  }, []);

  return {
    columns,
    activeItemId,
    isDragging,
    /** @internal */ _handleDragStart: handleDragStart,
    /** @internal */ _handleDrop: handleDrop,
    /** @internal */ _handleDragEnd: handleDragEnd,
  } as UseKanbanResult<T> & {
    _handleDragStart: (id: string) => void;
    _handleDrop: (
      itemId: string,
      from: string,
      to: string,
      index: number,
    ) => void;
    _handleDragEnd: () => void;
  };
}
