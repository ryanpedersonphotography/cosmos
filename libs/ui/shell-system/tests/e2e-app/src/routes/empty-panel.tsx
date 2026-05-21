import * as React from 'react';
import {
  Shell,
  DockSurface,
  composeRegistries,
  createToolRegistry,
  defineTool,
  defineConfiguration,
  type DockPanelSpec,
  type DockviewApi,
  type ToolCatalog,
} from 'shell-system';

import { EmptyPanel, useChooserDialog } from './empty-panel-shared';

interface EditorParams {
  storyId?: string;
}

function StoryEditor({ params }: { params?: EditorParams }) {
  return <div>editor for {params?.storyId ?? '(unknown)'}</div>;
}
function OutlineList() {
  return (
    <ol className="outline-list">
      <li>beat-1</li>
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
const registry = composeRegistries(
  createToolRegistry(writingCatalog),
  createToolRegistry(structureCatalog),
  createToolRegistry(placeholderCatalog),
);
// Chooser excludes the placeholder itself.
const chooserRegistry = composeRegistries(
  createToolRegistry(writingCatalog),
  createToolRegistry(structureCatalog),
);

const initialLayout: DockPanelSpec[] = [
  registry.makePanelSpec({
    id: 'editor-lab-notebook',
    toolId: 'editor',
    configId: 'default',
    params: { storyId: 'lab-notebook' },
    title: 'Draft',
  }),
  {
    id: 'placeholder-1',
    toolId: 'empty-panel',
    title: 'Empty',
    params: { panelId: 'placeholder-1' },
    position: { referencePanel: 'editor-lab-notebook', direction: 'right' },
  },
];

// `/empty-panel` — empty-panel placeholder in a dockview group + chooser
// flow + registry with `empty-panel` excluded from picks. Hosts
// `empty-panel.spec.ts` (Phase 1.2).
export function EmptyPanelRoute() {
  const apiRef = React.useRef<DockviewApi | null>(null);
  const chooserDialog = useChooserDialog({ apiRef, chooserRegistry, surfaceRegistry: registry });
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={{ top: 0, left: 0, right: 0, bottom: 0, footer: 0 }}
    >
      <Shell.Center>
        <DockSurface
          tools={registry.tools}
          initialLayout={initialLayout}
          onReady={(api) => {
            apiRef.current = api;
          }}
        />
        {chooserDialog}
      </Shell.Center>
    </Shell>
  );
}
