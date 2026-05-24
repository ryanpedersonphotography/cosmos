import type * as React from 'react';

export type DropCardinality = 'single' | 'multi';

export interface UseDropSlotOptions<T> {
  accept: string | string[];
  cardinality: DropCardinality;
  unique?: boolean;
  items?: T[];
  getItemId?: (item: T) => string;
  onDrop?: (item: T) => void;
  onReplace?: (incoming: T, replaced: T) => void;
  canAccept?: (item: T) => boolean;
}

export interface UseDropSlotResult {
  ref: React.RefCallback<HTMLElement>;
  isOver: boolean;
  canDrop: boolean;
  isRejected: boolean;
}

export interface UseDragSourceOptions<T> {
  type: string;
  data: T;
  dragHandle?: React.RefObject<HTMLElement | null>;
  externalData?: () => Record<string, string>;
}

export interface UseDragSourceResult {
  ref: React.RefCallback<HTMLElement>;
  isDragging: boolean;
}

export interface DropIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  isOver?: boolean;
  canDrop?: boolean;
  isRejected?: boolean;
  ref?: React.Ref<HTMLDivElement>;
}
