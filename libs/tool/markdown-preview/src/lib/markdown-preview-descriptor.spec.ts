import { describe, it, expect } from 'vitest';
import { markdownPreviewTool } from './markdown-preview-descriptor';

describe('markdownPreviewTool descriptor', () => {
  it('has stable id and label', () => {
    expect(markdownPreviewTool.id).toBe('markdown-preview');
    expect(markdownPreviewTool.label).toBe('Markdown Preview');
  });

  it('has a Component function', () => {
    expect(typeof markdownPreviewTool.Component).toBe('function');
  });
});
