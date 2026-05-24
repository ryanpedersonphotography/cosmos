import { lazy, Suspense } from 'react';
import { defineTool } from '@cosmos/shell-system';
import type { BeatBoardParams } from './types';

const LazyComponent = lazy(() =>
  import('./beat-board-component').then((m) => ({ default: m.BeatBoardComponent })),
);

function BeatBoardLazy(props: { params?: BeatBoardParams }) {
  return <Suspense fallback={null}><LazyComponent {...props} /></Suspense>;
}

export const beatBoardTool = defineTool<BeatBoardParams>({
  id: 'beat-board',
  label: 'Beat Board',
  description: 'Story beat kanban board — organize narrative beats across outline, drafting, revision, and done columns.',
  Component: BeatBoardLazy,
});
