import { useEffect, useRef, useState, useCallback } from 'react';
import { dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import type { UseDropSlotOptions, UseDropSlotResult } from './types';

export function useDropSlot<T>(
  options: UseDropSlotOptions<T>,
): UseDropSlotResult {
  const { accept } = options;

  const elementRef = useRef<HTMLElement | null>(null);
  const [isOver, setIsOver] = useState(false);
  const [canDropState, setCanDrop] = useState(false);
  const [isRejected, setIsRejected] = useState(false);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const acceptSet = useRef<Set<string>>(new Set());
  acceptSet.current = new Set(Array.isArray(accept) ? accept : [accept]);

  const ref: React.RefCallback<HTMLElement> = useCallback((el: HTMLElement | null) => {
    elementRef.current = el;
  }, []);

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    return dropTargetForElements({
      element: el,
      canDrop: ({ source }) => {
        const sourceType = source.data.type as string;
        return acceptSet.current.has(sourceType);
      },
      getData: () => ({
        type: 'drop-slot',
        accept: Array.from(acceptSet.current),
      }),
      onDragEnter: ({ source }) => {
        setIsOver(true);
        const incoming = source.data.payload as T;
        const accepted = evaluateAcceptance(incoming, optionsRef.current);
        setCanDrop(accepted);
        setIsRejected(!accepted);
      },
      onDrag: ({ source }) => {
        const incoming = source.data.payload as T;
        const accepted = evaluateAcceptance(incoming, optionsRef.current);
        setCanDrop(accepted);
        setIsRejected(!accepted);
      },
      onDragLeave: () => {
        setIsOver(false);
        setCanDrop(false);
        setIsRejected(false);
      },
      onDrop: ({ source }) => {
        setIsOver(false);
        setCanDrop(false);
        setIsRejected(false);

        const incoming = source.data.payload as T;
        const opts = optionsRef.current;

        if (!evaluateAcceptance(incoming, opts)) return;

        if (opts.cardinality === 'single') {
          if (opts.items && opts.items.length > 0) {
            if (opts.onReplace) {
              opts.onReplace(incoming, opts.items[0]);
            }
          } else {
            opts.onDrop?.(incoming);
          }
        } else {
          opts.onDrop?.(incoming);
        }
      },
    });
  }, []);

  return { ref, isOver, canDrop: canDropState, isRejected };
}

function evaluateAcceptance<T>(incoming: T, opts: UseDropSlotOptions<T>): boolean {
  if (opts.canAccept && !opts.canAccept(incoming)) return false;

  if (opts.cardinality === 'single' && opts.items && opts.items.length > 0 && !opts.onReplace) {
    return false;
  }

  if (opts.cardinality === 'multi' && opts.unique && opts.items && opts.getItemId) {
    const incomingId = opts.getItemId(incoming);
    const existingIds = new Set(opts.items.map(opts.getItemId));
    if (existingIds.has(incomingId)) return false;
  }

  return true;
}
