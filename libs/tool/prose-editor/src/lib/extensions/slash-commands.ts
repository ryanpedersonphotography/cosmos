import { Extension } from '@tiptap/core';
import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion';
import type { Editor, Range } from '@tiptap/core';

export interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  run: (props: { editor: Editor; range: Range }) => void;
}

export const DEFAULT_SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'heading-1',
    label: 'Heading 1',
    description: 'Large section heading',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run();
    },
  },
  {
    id: 'heading-2',
    label: 'Heading 2',
    description: 'Medium section heading',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run();
    },
  },
  {
    id: 'heading-3',
    label: 'Heading 3',
    description: 'Small section heading',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run();
    },
  },
  {
    id: 'bullet-list',
    label: 'Bullet List',
    description: 'Unordered list',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    id: 'ordered-list',
    label: 'Numbered List',
    description: 'Ordered list',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    id: 'blockquote',
    label: 'Quote',
    description: 'Block quote',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    },
  },
  {
    id: 'code-block',
    label: 'Code Block',
    description: 'Fenced code block',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
  },
  {
    id: 'horizontal-rule',
    label: 'Divider',
    description: 'Horizontal rule',
    run: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHorizontalRule().run();
    },
  },
];

export function createSlashCommandExtension(
  commands: SlashCommandItem[] = DEFAULT_SLASH_COMMANDS,
  onRender?: SuggestionOptions['render'],
) {
  return Extension.create({
    name: 'slashCommands',
    addOptions() {
      return {
        suggestion: {
          char: '/',
          startOfLine: false,
          command: ({
            editor,
            range,
            props,
          }: {
            editor: Editor;
            range: Range;
            props: SlashCommandItem;
          }) => {
            props.run({ editor, range });
          },
          items: ({ query }: { query: string }) => {
            return commands.filter((item) =>
              item.label.toLowerCase().includes(query.toLowerCase()),
            );
          },
          render: onRender,
        } satisfies Partial<SuggestionOptions>,
      };
    },
    addProseMirrorPlugins() {
      return [
        Suggestion({
          editor: this.editor,
          ...this.options.suggestion,
        }),
      ];
    },
  });
}
