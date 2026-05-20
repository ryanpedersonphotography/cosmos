import { defineTool } from '@cosmos/shell-system';
import { NotesScratchpadComponent } from './notes-scratchpad-component';
import type { NotesScratchpadParams } from './types';

export const notesScratchpadTool = defineTool<NotesScratchpadParams>({
  id: 'notes-scratchpad',
  label: 'Notes Scratchpad',
  description: 'A plain-text scratchpad for quick notes.',
  Component: NotesScratchpadComponent,
});
