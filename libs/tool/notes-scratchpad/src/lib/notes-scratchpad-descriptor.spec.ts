import { describe, it, expect } from 'vitest';
import { notesScratchpadTool } from './notes-scratchpad-descriptor';

describe('notesScratchpadTool descriptor', () => {
  it('has stable id and label', () => {
    expect(notesScratchpadTool.id).toBe('notes-scratchpad');
    expect(notesScratchpadTool.label).toBe('Notes Scratchpad');
  });

  it('has a Component function', () => {
    expect(typeof notesScratchpadTool.Component).toBe('function');
  });
});
