import {
  composeRegistries,
  createToolRegistry,
  defineConfiguration,
  defineTool,
  type ToolCatalog,
} from 'shell-system';

import { StoryEditor } from './tools/StoryEditor';
import { CharacterCards } from './tools/CharacterCards';
import { OutlineList } from './tools/OutlineList';
import { MindMap } from './tools/MindMap';
import { StoryList } from './tools/StoryList';

// ───────────────────────────── Writing system ─────────────────────────────

const writingCatalog: ToolCatalog = {
  tools: [
    defineTool<{
      storyId?: string;
      title?: string;
      spellCheck?: boolean;
    }>({
      id: 'editor',
      label: 'Editor',
      description: 'Prose editor with autosave',
      group: 'writing',
      Component: StoryEditor,
      configurations: [
        defineConfiguration({
          id: 'default',
          label: 'Default draft',
          params: { spellCheck: true },
        }),
        defineConfiguration({
          id: 'flow',
          label: 'Flow mode (no spellcheck)',
          description: 'Disable spellcheck for distraction-free drafting',
          params: { spellCheck: false },
        }),
      ],
    }),
    defineTool<{ activeStoryId?: string; onSelect?: (id: string) => void }>({
      id: 'story-list',
      label: 'Stories',
      group: 'writing',
      Component: StoryList,
    }),
  ],
};

// ───────────────────────────── Structure system ───────────────────────────

const structureCatalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'outline',
      label: 'Outline',
      description: 'Beat-by-beat structural checklist',
      group: 'structure',
      Component: OutlineList,
    }),
    defineTool({
      id: 'characters',
      label: 'Characters',
      description: 'Character cards for the current story',
      group: 'structure',
      Component: CharacterCards,
    }),
  ],
};

// ───────────────────────────── Brainstorm system ──────────────────────────

const brainstormCatalog: ToolCatalog = {
  tools: [
    defineTool<{
      layout?: 'radial' | 'tree';
      attachment?: { kind: string; id: string };
    }>({
      id: 'mind-map',
      label: 'Mind Map',
      description: 'Visualize story relationships',
      group: 'brainstorm',
      Component: MindMap,
      configurations: [
        defineConfiguration({
          id: 'radial',
          label: 'Radial',
          description: 'Theme at the center, ideas radiating out',
          params: { layout: 'radial' },
        }),
        defineConfiguration({
          id: 'tree',
          label: 'Tree',
          description: 'Hierarchical breakdown',
          params: { layout: 'tree' },
        }),
      ],
    }),
  ],
};

export { writingCatalog, structureCatalog, brainstormCatalog };

export const storyRegistry = composeRegistries(
  createToolRegistry(writingCatalog),
  createToolRegistry(structureCatalog),
  createToolRegistry(brainstormCatalog),
);
