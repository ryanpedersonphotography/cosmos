import * as React from 'react';
import {
  Shell,
  Toolbar,
  DockSurface,
  composeRegistries,
  createToolRegistry,
  defineTool,
  defineConfiguration,
  type DockPanelSpec,
  type DockviewApi,
  type ToolCatalog,
} from 'shell-system';

import { useStoryLayout } from './use-story-layout';
import { EmptyPanel, useChooserDialog } from './empty-panel-shared';

interface EditorParams {
  storyId?: string;
}

function StoryEditor({ params }: { params?: EditorParams }) {
  return <div data-testid="story-editor">editor for {params?.storyId ?? '(unknown)'}</div>;
}
function OutlineList() {
  return (
    <ol className="outline-list">
      <li>beat-1</li>
      <li>beat-2</li>
    </ol>
  );
}

const writingCatalog: ToolCatalog = {
  tools: [
    defineTool<EditorParams>({
      id: 'editor',
      label: 'Editor',
      group: 'writing',
      Component: StoryEditor,
      configurations: [defineConfiguration({ id: 'default', label: 'Default draft', params: {} })],
    }),
  ],
};
const structureCatalog: ToolCatalog = {
  tools: [
    defineTool({ id: 'outline', label: 'Outline', group: 'structure', Component: OutlineList }),
  ],
};
const placeholderCatalog: ToolCatalog = {
  tools: [
    defineTool({
      id: 'empty-panel',
      label: 'Empty panel',
      group: 'placeholder',
      Component: EmptyPanel,
    }),
  ],
};
const storyRegistry = composeRegistries(
  createToolRegistry(writingCatalog),
  createToolRegistry(structureCatalog),
  createToolRegistry(placeholderCatalog),
);
const chooserRegistry = composeRegistries(
  createToolRegistry(writingCatalog),
  createToolRegistry(structureCatalog),
);

const STORIES = [
  { id: 'lab-notebook', title: 'The Lab Notebook' },
  { id: 'gilded-cage', title: 'Gilded Cage' },
  { id: 'undelivered', title: 'Undelivered' },
] as const;

function makeDraftLayout(storyId: string): DockPanelSpec[] {
  return [
    storyRegistry.makePanelSpec({
      id: `editor-${storyId}`,
      toolId: 'editor',
      configId: 'default',
      params: { storyId },
      title: 'Draft',
    }),
    {
      id: 'placeholder-1',
      toolId: 'empty-panel',
      title: 'Empty',
      params: { panelId: 'placeholder-1' },
      position: { referencePanel: `editor-${storyId}`, direction: 'right' },
    },
  ];
}

// `/story-persistence` — useStoryLayout (v1 → v2 versioned storage) wired
// against 3 stories + story-switcher + dockview substrate + empty-panel
// chooser flow. Hosts `corruption-recovery.spec.ts` AND
// `story-switcher.spec.ts` (Phase 1.2).
export function StoryPersistenceRoute() {
  const [storyId, setStoryId] = React.useState<string>('lab-notebook');
  const [persisted, writePersisted] = useStoryLayout(storyId);
  const apiRef = React.useRef<DockviewApi | null>(null);
  const chooserDialog = useChooserDialog({
    apiRef,
    chooserRegistry,
    surfaceRegistry: storyRegistry,
  });
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={{ top: 36, left: 0, right: 0, bottom: 0, footer: 22 }}
    >
      <Shell.Top>
        <Toolbar>
          <div data-testid="story-switcher">
            <Toolbar.Label>Story</Toolbar.Label>
            {STORIES.map((s) => (
              <Toolbar.Item
                key={s.id}
                active={storyId === s.id}
                onClick={() => {
                  setStoryId(s.id);
                }}
                data-testid={`story-switcher-${s.id}`}
              >
                {s.title}
              </Toolbar.Item>
            ))}
          </div>
        </Toolbar>
      </Shell.Top>
      <Shell.Center>
        <DockSurface
          key={storyId}
          tools={storyRegistry.tools}
          initialLayout={makeDraftLayout(storyId)}
          layout={persisted?.layout}
          onLayoutChange={(snapshot) => {
            writePersisted({ layout: snapshot, metadata: { createdAt: new Date().toISOString() } });
          }}
          onReady={(api) => {
            apiRef.current = api;
          }}
        />
        {chooserDialog}
      </Shell.Center>
      <Shell.Footer>
        <div role="status" aria-label="Status">
          <span>story: {storyId}</span>
        </div>
      </Shell.Footer>
    </Shell>
  );
}
