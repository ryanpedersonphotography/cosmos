import { lazy, Suspense } from 'react';
import { defineTool } from '@cosmos/shell-system';
import type { NotesScratchpadParams } from './types';

const LazyComponent = lazy(() =>
  import('./notes-scratchpad-component').then((m) => ({ default: m.NotesScratchpadComponent })),
);

function NotesScratchpadLazy(props: { params?: NotesScratchpadParams }) {
  return <Suspense fallback={null}><LazyComponent {...props} /></Suspense>;
}

export const notesScratchpadTool = defineTool<NotesScratchpadParams>({
  id: 'notes-scratchpad',
  label: 'Notes Scratchpad',
  description: 'A plain-text scratchpad for quick notes.',
  Component: NotesScratchpadLazy,
});
