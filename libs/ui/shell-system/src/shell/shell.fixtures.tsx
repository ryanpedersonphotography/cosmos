import React from 'react';
import { Toolbar, Panel, ShellRegionToggle } from '@cosmos/shell-system';
import type { ModeConfig } from '@cosmos/shell-system';

export function AppToolbar() {
  return (
    <Toolbar>
      <Toolbar.Label>Cosmos Workspace</Toolbar.Label>
      <Toolbar.Spacer />
    </Toolbar>
  );
}

export function NavigatorPanel() {
  return (
    <Panel>
      <Panel.Header
        title="Navigator"
        actions={<ShellRegionToggle region="left" label="Toggle navigator" data-testid="toggle-left" />}
      />
      <Panel.Body>
        <div style={{ padding: '8px 12px', fontSize: 'var(--shell-text-sm)', fontFamily: 'var(--shell-font-sans)', color: 'var(--shell-fg-color)' }}>
          <div style={{ marginBottom: 8, fontWeight: 600 }}>Project</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {['Chapter 1', 'Chapter 2', 'Chapter 3', 'Characters', 'World Bible'].map((item) => (
              <li key={item} style={{ padding: '4px 8px', borderRadius: 'var(--shell-radius-input)', cursor: 'pointer' }}>{item}</li>
            ))}
          </ul>
        </div>
      </Panel.Body>
    </Panel>
  );
}

export function EditorPanel() {
  return (
    <Panel>
      <Panel.Header title="Editor" />
      <Panel.Body>
        <div style={{ padding: '12px 16px', fontFamily: 'var(--shell-font-sans)', color: 'var(--shell-fg-color)' }}>
          <h2 style={{ fontSize: 'var(--shell-text-sm)', fontWeight: 600, margin: '0 0 12px' }}>Chapter 1</h2>
          <p style={{ fontSize: 'var(--shell-text-sm)', lineHeight: 1.6, opacity: 0.8, margin: 0 }}>
            The rain hadn't stopped for three days. Inside the observatory, the instruments hummed
            with a patience their operator had long since lost. Dr. Vasquez pressed her forehead
            against the cold glass and watched the water trace its way down the dome.
          </p>
        </div>
      </Panel.Body>
    </Panel>
  );
}

export function InspectorPanel() {
  return (
    <Panel tone="muted">
      <Panel.Header
        title="Inspector"
        actions={<ShellRegionToggle region="right" label="Toggle inspector" data-testid="toggle-right" />}
      />
      <Panel.Body>
        <div style={{ padding: '8px 12px', fontSize: 'var(--shell-text-xs)', fontFamily: 'var(--shell-font-sans)', color: 'var(--shell-fg-color)', opacity: 0.7 }}>
          <div style={{ marginBottom: 8 }}>Type: Scene</div>
          <div style={{ marginBottom: 8 }}>Words: 2,847</div>
          <div style={{ marginBottom: 8 }}>Status: Draft</div>
          <div>Modified: Today, 14:32</div>
        </div>
      </Panel.Body>
    </Panel>
  );
}

export function TerminalPanel() {
  return (
    <Panel tone="muted">
      <Panel.Header
        title="Terminal"
        actions={<ShellRegionToggle region="bottom" label="Toggle terminal" data-testid="toggle-bottom" />}
      />
      <Panel.Body>
        <div style={{ padding: '8px 12px', fontFamily: 'var(--shell-font-mono)', fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)', opacity: 0.6 }}>
          $ compile --format epub --draft<br />
          Compiling 12 scenes... done (0.8s)<br />
          Output: build/draft-2024-01-15.epub<br />
          $ _
        </div>
      </Panel.Body>
    </Panel>
  );
}

export function StatusBar() {
  return (
    <Toolbar>
      <Toolbar.Label>Ln 42, Col 18</Toolbar.Label>
      <Toolbar.Spacer />
      <Toolbar.Label>UTF-8</Toolbar.Label>
      <Toolbar.Label>Draft</Toolbar.Label>
    </Toolbar>
  );
}

export function ToggleToolbar() {
  return (
    <Toolbar>
      <Toolbar.Label>Cosmos Workspace</Toolbar.Label>
      <Toolbar.Spacer />
      <ShellRegionToggle region="left" label="Toggle navigator" data-testid="toggle-left" />
      <ShellRegionToggle region="bottom" label="Toggle terminal" data-testid="toggle-bottom" />
      <ShellRegionToggle region="right" label="Toggle inspector" data-testid="toggle-right" />
    </Toolbar>
  );
}

export const sampleModes: Record<string, ModeConfig> = {
  writing: {
    layout: {
      shell: {
        sizes: { top: 36, left: 200, right: 0, bottom: 0, footer: 24 },
        collapsed: { right: true, bottom: true },
      },
    },
  },
  debugging: {
    layout: {
      shell: {
        sizes: { top: 36, left: 200, right: 280, bottom: 180, footer: 24 },
        collapsed: {},
      },
    },
  },
};
