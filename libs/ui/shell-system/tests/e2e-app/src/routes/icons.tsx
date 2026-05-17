import {
  Shell,
  Panel,
  PanelAction,
  Toolbar,
  Folder,
  Info,
  Kebab,
  Play,
  Refresh,
  Close,
  Plus,
} from 'shell-system';

// `/icons` — Shell with 4 panel headers (Files / Outline / Inspector / Console)
// backed by migrated icon primitives + 3 action buttons (Refresh / Clear
// console / New file). Hosts `icons.spec.ts` (Phase 1.2).
export function IconsRoute() {
  return (
    <Shell
      className="shell-theme-default shell-mode-dark shell-style-voyager"
      defaultSizes={{ top: 0, left: 220, right: 260, bottom: 160, footer: 0 }}
    >
      <Shell.Left>
        <Panel>
          <Panel.Header
            title="Files"
            icon={<Folder />}
            actions={<PanelAction aria-label="New file" icon={<Plus />} />}
          />
          <Panel.Body>Files contents.</Panel.Body>
        </Panel>
      </Shell.Left>
      <Shell.Center>
        <Panel>
          <Panel.Header title="Outline" icon={<Kebab />} />
          <Panel.Body>Outline contents.</Panel.Body>
        </Panel>
      </Shell.Center>
      <Shell.Right>
        <Panel>
          <Panel.Header title="Inspector" icon={<Info />} />
          <Panel.Body>Inspector contents.</Panel.Body>
        </Panel>
      </Shell.Right>
      <Shell.Bottom>
        <Panel>
          <Panel.Header
            title="Console"
            icon={<Play />}
            actions={
              <>
                <PanelAction aria-label="Refresh" icon={<Refresh />} />
                <PanelAction aria-label="Clear console" icon={<Close />} />
              </>
            }
          />
          <Panel.Body>Console contents.</Panel.Body>
        </Panel>
      </Shell.Bottom>
      <Shell.Footer>
        <Toolbar>
          <Toolbar.Label>icons harness</Toolbar.Label>
        </Toolbar>
      </Shell.Footer>
    </Shell>
  );
}
