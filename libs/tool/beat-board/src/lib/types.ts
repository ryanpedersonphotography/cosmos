import type { KanbanColumnData } from '@cosmos/kanban-board';

export interface Beat {
  id: string;
  title: string;
  description: string;
  scene?: string;
  characters: string[];
  location?: string;
  status: 'outline' | 'drafting' | 'revision' | 'done';
  labels: string[];
}

export type BeatColumn = KanbanColumnData<Beat>;

export interface BeatBoardState {
  columns: BeatColumn[];
  nextBeatId: number;
}

export interface BeatBoardParams {
  instanceId: string;
}
