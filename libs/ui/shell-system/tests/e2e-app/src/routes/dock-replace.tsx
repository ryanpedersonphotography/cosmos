import * as React from 'react';
import {
  Shell,
  Toolbar,
  DockSurface,
  replaceDockPanel,
  type DockPanelSpec,
  type DockSurfaceProps,
  type DockviewApi,
} from 'shell-system';

interface EditorParams {
  filename?: string;
}

function Welcome() {
  return <div data-testid="welcome-tool">welcome</div>;
}
function Editor({ params }: { params?: EditorParams }) {
  return <div data-testid="editor-tool">file: {params?.filename ?? 'main.tsx'}</div>;
}
function Outline() {
  return <div data-testid="outline-tool">outline contents</div>;
}

const tools = {
  welcome: Welcome,
  editor: Editor,
  outline: Outline,
} satisfies DockSurfaceProps['tools'];

const initialLayout: DockPanelSpec[] = [
  { id: 'welcome', toolId: 'welcome', title: 'welcome' },
  {
    id: 'main.tsx',
    toolId: 'editor',
    params: { filename: 'main.tsx' },
    position: { referencePanel: 'welcome', direction: 'within' },
  },
  {
    id: 'App.tsx',
    toolId: 'editor',
    params: { filename: 'App.tsx' },
    position: { referencePanel: 'main.tsx', direction: 'within' },
  },
];

// `/dock-replace` — DockSurface + 2 driver buttons exercising both branches
// of `replaceDockPanel`. Hosts `dock-surface-replace.spec.ts` (Phase 1.2).
export function DockReplaceRoute() {
  const apiRef = React.useRef<DockviewApi | null>(null);
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={{ top: 32, left: 0, right: 0, bottom: 0, footer: 0 }}
    >
      <Shell.Top>
        <Toolbar>
          <Toolbar.Label>dock-replace</Toolbar.Label>
          <Toolbar.Spacer />
          <Toolbar.Item
            aria-label="Update editor params"
            onClick={() => {
              if (apiRef.current)
                replaceDockPanel(
                  apiRef.current,
                  'main.tsx',
                  { toolId: 'editor', params: { filename: 'replaced.tsx' } },
                  { tools },
                );
            }}
          >
            Update editor params
          </Toolbar.Item>
          <Toolbar.Item
            aria-label="Replace welcome with outline"
            onClick={() => {
              if (apiRef.current)
                replaceDockPanel(
                  apiRef.current,
                  'welcome',
                  { toolId: 'outline', title: 'Outline (replaced)' },
                  { tools },
                );
            }}
          >
            Replace welcome with outline
          </Toolbar.Item>
        </Toolbar>
      </Shell.Top>
      <Shell.Center>
        <DockSurface
          tools={tools}
          initialLayout={initialLayout}
          onReady={(api) => {
            apiRef.current = api;
          }}
        />
      </Shell.Center>
    </Shell>
  );
}
