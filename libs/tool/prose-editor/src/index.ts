export { proseEditorTool } from './lib/prose-editor-descriptor';
export { useProseEditor } from './lib/use-prose-editor';
export type { UseProseEditorOptions, UseProseEditorResult } from './lib/use-prose-editor';
export {
  createMentionExtension,
  createSlashCommandExtension,
  DEFAULT_SLASH_COMMANDS,
  WordCount,
} from './lib/extensions';
export type { SlashCommandItem, WordCountStorage } from './lib/extensions';
export type {
  ProseEditorParams,
  ProseEditorState,
  EntityMention,
  EntityKind,
} from './lib/types';
