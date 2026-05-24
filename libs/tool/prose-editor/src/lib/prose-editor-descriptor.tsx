import { lazy, Suspense } from 'react';
import { defineTool } from '@cosmos/shell-system';
import type { ProseEditorParams } from './types';

const LazyComponent = lazy(() =>
  import('./prose-editor-component').then((m) => ({ default: m.ProseEditorComponent })),
);

function ProseEditorLazy(props: { params?: ProseEditorParams }) {
  return <Suspense fallback={null}><LazyComponent {...props} /></Suspense>;
}

export const proseEditorTool = defineTool<ProseEditorParams>({
  id: 'prose-editor',
  label: 'Prose Editor',
  description: 'Rich text editor for narrative prose — scenes, character bios, world lore. Type / for block commands.',
  Component: ProseEditorLazy,
});
