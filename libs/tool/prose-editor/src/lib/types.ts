import type { JSONContent } from '@tiptap/core';

export type EntityKind = 'character' | 'scene' | 'location';

export interface EntityMention {
  id: string;
  label: string;
  kind: EntityKind;
}

export interface ProseEditorParams {
  instanceId: string;
  documentTitle?: string;
}

export interface ProseEditorState {
  title: string;
  content: JSONContent;
  wordCount: number;
}

export interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  icon?: string;
  run: (props: { editor: unknown; range: unknown }) => void;
}
