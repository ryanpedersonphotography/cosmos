import { lazy, Suspense } from 'react';
import { defineTool } from '@cosmos/shell-system';
import type { MarkdownPreviewParams } from './types';

const LazyComponent = lazy(() =>
  import('./markdown-preview-component').then((m) => ({ default: m.MarkdownPreviewComponent })),
);

function MarkdownPreviewLazy(props: { params?: MarkdownPreviewParams }) {
  return <Suspense fallback={null}><LazyComponent {...props} /></Suspense>;
}

export const markdownPreviewTool = defineTool<MarkdownPreviewParams>({
  id: 'markdown-preview',
  label: 'Markdown Preview',
  description: 'Edit markdown with a live preview side-by-side.',
  Component: MarkdownPreviewLazy,
});
