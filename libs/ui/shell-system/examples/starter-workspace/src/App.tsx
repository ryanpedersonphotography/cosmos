import * as React from 'react';
import {
  Shell,
  Panel,
  PanelAction,
  Toolbar,
  Tooltip,
  DockSurface,
  Dialog,
  ShellRegionToggle,
  Toaster,
  addDockPanel,
  useDialog,
  useLocalStorageLayout,
  useToast,
  useTooltip,
  type DockviewApi,
  type SerializedShellLayout,
} from 'shell-system';
import { catalog } from './catalog';

const STORAGE_KEY = 'starter-workspace.layout';

// Default Shell region sizes on first mount. Without this, Shell's
// uncontrolled defaults are 0 for every edge region — the toolbar /
// side panels / footer would render as zero-sized strips. Resizing
// works after first mount; the new sizes persist via the hook below.
const DEFAULT_LAYOUT: SerializedShellLayout = {
  shell: {
    sizes: { top: 32, left: 220, right: 260, bottom: 160, footer: 22 },
    collapsed: {
      top: false,
      left: false,
      right: false,
      bottom: false,
      footer: false,
    },
  },
};

function NotifyButton() {
  // Phase 1.4 — minimal toast demo. Pushes a single info toast with
  // the default auto-dismiss timing so consumers see the primitive
  // working without wiring up severity / sticky semantics first.
  const { push } = useToast();
  return (
    <Toolbar.Item
      onClick={() => {
        push({ title: 'Saved', description: 'Workspace state was persisted.' });
      }}
      data-testid="notify-button"
    >
      Notify
    </Toolbar.Item>
  );
}

function InspectorRefreshAction() {
  // Phase 1.6 — minimal tooltip demo. Wraps ONE PanelAction with a
  // tooltip via `getTriggerProps` spread onto the action button.
  // Hover-or-focus shows the tooltip; Escape dismisses (A18 chosen).
  const tip = useTooltip({ placement: 'bottom' });
  return (
    <>
      <PanelAction
        aria-label="Refresh inspector"
        data-testid="inspector-refresh"
        {...tip.getTriggerProps()}
      >
        ↻
      </PanelAction>
      <Tooltip {...tip.getTooltipProps()}>Refresh inspector</Tooltip>
    </>
  );
}

function ConfirmDeleteButton() {
  // Phase 1.5 — minimal dialog demo. Opens a confirm-delete dialog with
  // Cancel / Delete buttons. Wiring shows: trigger props on the Toolbar
  // item, dialog/backdrop prop bundles on `<Dialog>`, and `hide()` from
  // the button click handlers. closeOnBackdropClick stays at its default
  // (true) — backdrop click cancels just like Cancel.
  const dialog = useDialog();
  return (
    <>
      <Toolbar.Item {...dialog.getTriggerProps()} data-testid="confirm-delete-trigger">
        Delete…
      </Toolbar.Item>
      {dialog.open ? (
        <Dialog
          {...dialog.getDialogProps()}
          backdropProps={dialog.getBackdropProps()}
          aria-label="Confirm delete"
        >
          <h2 style={{ marginTop: 0 }}>Delete this thing?</h2>
          <p>Are you sure you want to delete this item?</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" data-testid="confirm-delete-cancel" onClick={dialog.hide}>
              Cancel
            </button>
            <button
              type="button"
              data-testid="confirm-delete-confirm"
              onClick={() => {
                dialog.hide();
              }}
            >
              Delete
            </button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}

export function App() {
  // Lesson 6 — layout persistence. useLocalStorageLayout returns the
  // `[layout, setLayout]` pair; the second arg is the first-mount fallback.
  const [layout, setLayout] = useLocalStorageLayout(STORAGE_KEY, DEFAULT_LAYOUT);

  // Mode is local React state (not the Mode system — keep starter simple).
  const [mode, setMode] = React.useState<'dark' | 'light'>('dark');

  // DockSurface API capture for runtime panel additions (Lesson 5).
  const [api, setApi] = React.useState<DockviewApi | null>(null);

  // Monotonic counter for runtime-added Notes panel ids — deterministic
  // across renders, test-friendly, no duplicate-id risk from rapid clicks.
  const nextNotesId = React.useRef(1);

  const handleOpenNotes = () => {
    if (!api) return;
    const id = `notes-${nextNotesId.current++}`;
    addDockPanel(
      api,
      { id, toolId: 'notes', title: 'Notes', params: { initialText: '' } },
      { tools: catalog },
    );
  };

  return (
    // Lesson 2 — appearance class composition. Three independent classes
    // applied to ONE element. See ADR-0001 for why they're not combined.
    <>
      <Shell
        className={`shell-theme-default shell-mode-${mode} shell-style-voyager`}
        sizes={layout?.shell?.sizes}
        collapsed={layout?.shell?.collapsed}
        onSizesChange={(sizes) => {
          setLayout((prev) => ({ ...prev, shell: { ...prev?.shell, sizes } }));
        }}
        onCollapsedChange={(collapsed) => {
          setLayout((prev) => ({ ...prev, shell: { ...prev?.shell, collapsed } }));
        }}
      >
        <Shell.Top>
          <Toolbar>
            <Toolbar.Label>starter-workspace</Toolbar.Label>
            <Toolbar.Spacer />
            <Toolbar.Item onClick={handleOpenNotes} disabled={!api}>
              + Open Notes
            </Toolbar.Item>
            <NotifyButton />
            <ConfirmDeleteButton />
            <Toolbar.Item
              onClick={() => {
                setMode((m) => (m === 'dark' ? 'light' : 'dark'));
              }}
              data-testid="mode-toggle"
            >
              {mode === 'dark' ? 'Light' : 'Dark'} mode
            </Toolbar.Item>
          </Toolbar>
        </Shell.Top>

        <Shell.Left>
          <Panel>
            <Panel.Header
              title="Project"
              actions={
                <ShellRegionToggle
                  region="left"
                  label="Toggle project rail"
                  data-testid="toggle-left-region"
                />
              }
            />
            <Panel.Body>
              <p>Left rail. Replace with your own navigation.</p>
            </Panel.Body>
          </Panel>
        </Shell.Left>

        {/* Lesson 4 — DockSurface usage. Tools come from the catalog;
          initialLayout seeds one panel; layout/onLayoutChange wire
          dock state into the same persistence hook above. */}
        <Shell.Center>
          <DockSurface
            tools={catalog}
            initialLayout={[{ id: 'welcome', toolId: 'welcome', title: 'Welcome' }]}
            layout={layout?.docks?.main}
            onLayoutChange={(docksMain) => {
              setLayout((prev) => ({
                ...prev,
                docks: { ...prev?.docks, main: docksMain },
              }));
            }}
            onReady={setApi}
          />
        </Shell.Center>

        <Shell.Right>
          <Panel>
            <Panel.Header title="Inspector" actions={<InspectorRefreshAction />} />
            <Panel.Body>
              <p>Right rail. Replace with your own context surface.</p>
            </Panel.Body>
          </Panel>
        </Shell.Right>

        <Shell.Bottom>
          <Panel>
            <Panel.Header>Output</Panel.Header>
            <Panel.Body>
              <p>Bottom rail. Replace with logs / terminal / status.</p>
            </Panel.Body>
          </Panel>
        </Shell.Bottom>

        <Shell.Footer>
          <Toolbar>
            <Toolbar.Label>Ready · {mode}</Toolbar.Label>
          </Toolbar>
        </Shell.Footer>
      </Shell>
      {/* Phase 1.4 — Toaster outlet. Mounted as a sibling of Shell so it
        renders on top of the workspace without being clipped by any
        region. The starter does not portal; consumers needing portal
        semantics wrap the Toaster themselves. */}
      <Toaster />
    </>
  );
}
