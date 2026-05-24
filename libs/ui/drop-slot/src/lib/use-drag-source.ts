import { useEffect, useRef, useState, useCallback } from 'react';
import { draggable } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import type { UseDragSourceOptions, UseDragSourceResult } from './types';

export function useDragSource<T>(
  options: UseDragSourceOptions<T>,
): UseDragSourceResult {
  const elementRef = useRef<HTMLElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const ref: React.RefCallback<HTMLElement> = useCallback((el: HTMLElement | null) => {
    elementRef.current = el;
  }, []);

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    return draggable({
      element: el,
      dragHandle: optionsRef.current.dragHandle?.current ?? undefined,
      getInitialData: () => ({
        type: optionsRef.current.type,
        payload: optionsRef.current.data,
      }),
      getInitialDataForExternal: optionsRef.current.externalData
        ? () => optionsRef.current.externalData!()
        : undefined,
      onDragStart: () => setIsDragging(true),
      onDrop: () => setIsDragging(false),
    });
  }, []);

  return { ref, isDragging };
}
