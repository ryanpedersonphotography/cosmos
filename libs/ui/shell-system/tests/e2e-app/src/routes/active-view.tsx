import * as React from 'react';
import {
  ActiveViewProvider,
  DockSurface,
  Shell,
  Toolbar,
  useActiveView,
  type DockPanelSpec,
  type DockSurfaceProps,
  type DockviewApi,
} from 'shell-system';

/**
 * `/active-view` — Playwright smoke route for `useActiveView` + the
 * dockview-event bridge.
 *
 * Mounts a `<DockSurface>` with two panels (`panel-A`, `panel-B`) inside
 * an `<ActiveViewProvider dockviewApi={api}>`. A status readout shows
 * the current `activeViewId`. Two driver buttons activate each panel
 * imperatively via the dockview API — that's what the spec asserts
 * propagates through `onDidActivePanelChange` into `activeViewId`.
 *
 * Real focus-event bubbling (tab navigation, drag-and-drop tab
 * activation) is covered by the Playwright spec rather than jsdom
 * unit tests, per pre-flight finding `jsdom-focus-event-reliability`.
 */

function PanelABody() {
  return (
    <div data-testid="panel-A-body" tabIndex={0}>
      panel A body
    </div>
  );
}
function PanelBBody() {
  return (
    <div data-testid="panel-B-body" tabIndex={0}>
      panel B body
    </div>
  );
}

const tools = {
  'panel-A': PanelABody,
  'panel-B': PanelBBody,
} satisfies DockSurfaceProps['tools'];

const initialLayout: DockPanelSpec[] = [
  { id: 'panel-A', toolId: 'panel-A', title: 'Panel A' },
  {
    id: 'panel-B',
    toolId: 'panel-B',
    title: 'Panel B',
    position: { referencePanel: 'panel-A', direction: 'right' },
  },
];

function ActiveViewReadout() {
  const { activeViewId } = useActiveView();
  return <span data-testid="active-view-id">{activeViewId ?? '(none)'}</span>;
}

function ActivateButtons({ apiRef }: { apiRef: React.RefObject<DockviewApi | null> }) {
  const { setActiveView } = useActiveView();
  return (
    <>
      <Toolbar.Item
        aria-label="Activate A"
        data-testid="activate-A"
        onClick={() => {
          apiRef.current?.getPanel('panel-A')?.api.setActive();
        }}
      >
        Activate A
      </Toolbar.Item>
      <Toolbar.Item
        aria-label="Activate B"
        data-testid="activate-B"
        onClick={() => {
          apiRef.current?.getPanel('panel-B')?.api.setActive();
        }}
      >
        Activate B
      </Toolbar.Item>
      <Toolbar.Item
        aria-label="Imperative set to manual-id"
        data-testid="imperative-set"
        onClick={() => {
          setActiveView('manual-id');
        }}
      >
        Imperative set
      </Toolbar.Item>
      <Toolbar.Item
        aria-label="Imperative clear"
        data-testid="imperative-clear"
        onClick={() => {
          setActiveView(null);
        }}
      >
        Imperative clear
      </Toolbar.Item>
    </>
  );
}

export function ActiveViewRoute(): React.ReactElement {
  const [api, setApi] = React.useState<DockviewApi | null>(null);
  const apiRef = React.useRef<DockviewApi | null>(null);
  apiRef.current = api;

  return (
    <ActiveViewProvider dockviewApi={api}>
      <Shell
        className="shell-theme-default shell-mode-dark shell-style-voyager"
        defaultSizes={{ top: 32, left: 0, right: 0, bottom: 0, footer: 22 }}
      >
        <Shell.Top>
          <Toolbar>
            <Toolbar.Label>active-view</Toolbar.Label>
            <Toolbar.Spacer />
            <ActivateButtons apiRef={apiRef} />
          </Toolbar>
        </Shell.Top>
        <Shell.Center>
          <DockSurface tools={tools} initialLayout={initialLayout} onReady={setApi} />
        </Shell.Center>
        <Shell.Footer>
          <Toolbar>
            <Toolbar.Label>active:</Toolbar.Label>
            <ActiveViewReadout />
          </Toolbar>
        </Shell.Footer>
      </Shell>
    </ActiveViewProvider>
  );
}
