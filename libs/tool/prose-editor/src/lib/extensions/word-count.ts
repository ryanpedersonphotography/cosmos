import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';

export interface WordCountStorage {
  words: number;
  characters: number;
}

export const WordCount = Extension.create<Record<string, never>, WordCountStorage>({
  name: 'wordCount',

  addStorage() {
    return { words: 0, characters: 0 };
  },

  addProseMirrorPlugins() {
    const { storage } = this;
    return [
      new Plugin({
        key: new PluginKey('wordCount'),
        view: () => ({
          update: (view) => {
            const text = view.state.doc.textContent;
            storage.words = text.split(/\s+/).filter(Boolean).length;
            storage.characters = text.length;
          },
        }),
      }),
    ];
  },
});
