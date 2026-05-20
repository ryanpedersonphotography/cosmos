import { defineTool } from '@cosmos/shell-system';
import { MarkdownPreviewComponent } from './markdown-preview-component';
import type { MarkdownPreviewParams } from './types';

export const markdownPreviewTool = defineTool<MarkdownPreviewParams>({
  id: 'markdown-preview',
  label: 'Markdown Preview',
  description: 'Edit markdown with a live preview side-by-side.',
  Component: MarkdownPreviewComponent,
});
