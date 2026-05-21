import * as React from 'react';
import {
  AddToolMenu,
  replaceDockPanel,
  type DockviewApi,
  type ToolPick,
  type ToolRegistry,
} from 'shell-system';

// Shared EmptyPanel tool component + chooser dialog wiring used by both
// the `/empty-panel` and `/story-persistence` routes (story-switcher.spec.ts
// uses the chooser flow to force a layout mutation).

interface EmptyPanelParams {
  panelId?: string;
}

export function EmptyPanel({ params }: { params?: EmptyPanelParams }) {
  const panelId = params?.panelId ?? '';
  const headingId = React.useId();
  const [menu, setMenu] = React.useState<{ x: number; y: number } | null>(null);
  const dismiss = () => {
    setMenu(null);
  };
  const openChooser = () => {
    dismiss();
    if (typeof window !== 'undefined')
      window.dispatchEvent(
        new CustomEvent('story-workspace:open-chooser', { detail: { panelId } }),
      );
  };
  return (
    <section
      aria-labelledby={headingId}
      data-testid="empty-panel"
      data-panel-id={panelId}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY });
      }}
      style={{ height: '100%', padding: 'var(--shell-space-16)' }}
    >
      <div
        className="story-empty-panel-inner"
        style={{ background: 'var(--shell-bg-2-color)', padding: 'var(--shell-space-16)' }}
      >
        <h2 id={headingId}>Empty panel</h2>
        <p>Right-click to configure</p>
      </div>
      {menu && (
        <>
          <div
            onClick={dismiss}
            onContextMenu={(e) => {
              e.preventDefault();
              dismiss();
            }}
            aria-hidden="true"
            style={{ position: 'fixed', inset: 0 }}
          />
          <div
            role="menu"
            data-testid="empty-panel-menu"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                dismiss();
              }
            }}
            style={{
              position: 'fixed',
              top: menu.y,
              left: menu.x,
              background: 'var(--shell-bg-2-color)',
              border: '1px solid var(--shell-border-color)',
            }}
          >
            <button
              type="button"
              role="menuitem"
              // biome-ignore lint/a11y/noAutofocus: matches the empty-panel default-renderer convention so keyboard users can dismiss with Escape on open.
              autoFocus
              onClick={openChooser}
            >
              Choose tool…
            </button>
          </div>
        </>
      )}
    </section>
  );
}

interface ChooserDialogProps {
  apiRef: React.RefObject<DockviewApi | null>;
  chooserRegistry: ToolRegistry;
  surfaceRegistry: ToolRegistry;
}

// `useChooserDialog` — listens for `story-workspace:open-chooser` CustomEvents
// from EmptyPanel and renders an `<AddToolMenu>` dialog that calls
// `replaceDockPanel` on pick. Tab position preserved.
export function useChooserDialog({ apiRef, chooserRegistry, surfaceRegistry }: ChooserDialogProps) {
  const [state, setState] = React.useState<{ panelId: string } | null>(null);
  React.useEffect(() => {
    const handle = (event: Event) => {
      const ev = event as CustomEvent<{ panelId?: string }>;
      const panelId = ev.detail.panelId;
      if (typeof panelId !== 'string' || panelId.length === 0) return;
      setState({ panelId });
    };
    window.addEventListener('story-workspace:open-chooser', handle);
    return () => {
      window.removeEventListener('story-workspace:open-chooser', handle);
    };
  }, []);
  const dismiss = React.useCallback(() => {
    setState(null);
  }, []);
  const handlePick = React.useCallback(
    (pick: ToolPick) => {
      const api = apiRef.current;
      const target = state?.panelId;
      if (!api || !target) {
        setState(null);
        return;
      }
      const spec = chooserRegistry.makePanelSpec({
        id: target,
        toolId: pick.toolId,
        configId: pick.configId,
      });
      replaceDockPanel(
        api,
        target,
        { toolId: pick.toolId, title: spec.title ?? pick.toolId, params: spec.params },
        { tools: surfaceRegistry.tools },
      );
      setState(null);
    },
    [state, apiRef, chooserRegistry, surfaceRegistry],
  );
  const dialog = state ? (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="empty-panel-chooser"
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          dismiss();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.4)',
        display: 'grid',
        placeItems: 'center',
        zIndex: 1000,
      }}
    >
      <div style={{ background: 'var(--shell-bg-1-color)', padding: 'var(--shell-space-12)' }}>
        <button type="button" aria-label="Close chooser" onClick={dismiss}>
          Close chooser
        </button>
        <AddToolMenu registry={chooserRegistry} onPick={handlePick} />
      </div>
    </div>
  ) : null;
  return dialog;
}
