import * as React from 'react';
import {
  AddToolMenu,
  Plus,
  Toolbar,
  addDockPanel,
  makePanelSpecFromToolPick,
  type DockviewApi,
  type ToolRegistry,
} from 'shell-system';

interface AddToolButtonProps {
  registry: ToolRegistry;
  api: DockviewApi | null;
}

/**
 * Toolbar item that opens an `<AddToolMenu>`. The picked tool flows
 * through `makePanelSpecFromToolPick` → `addDockPanel` so it lands as
 * a real new tab on the dock.
 */
export function AddToolButton({ registry, api }: AddToolButtonProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Toolbar.Item
        active={open}
        disabled={!api}
        aria-label="Add tool"
        onClick={() => {
          setOpen((v) => !v);
        }}
      >
        <Plus /> Add tool
      </Toolbar.Item>
      {open && (
        <AddToolMenu
          label="Add a tool"
          registry={registry}
          expandConfigurations
          onPick={(pick) => {
            if (!api) return;
            const id = `${pick.toolId}-${pick.configId ?? 'default'}-${Date.now().toString()}`;
            const spec = makePanelSpecFromToolPick({ registry, pick, id });
            addDockPanel(api, spec, { tools: registry.tools });
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
