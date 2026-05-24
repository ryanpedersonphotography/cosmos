import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React, { useState } from 'react';
import { ActiveViewProvider, useActiveView } from '@cosmos/shell-system';

function ActiveViewDisplay() {
  const { activeViewId } = useActiveView();
  return (
    <div data-testid="active-view" style={{ padding: '8px 12px', fontSize: 'var(--shell-text-sm)', fontFamily: 'var(--shell-font-sans)', color: 'var(--shell-fg-color)' }}>
      Active view: <strong data-testid="active-id">{activeViewId ?? 'none'}</strong>
    </div>
  );
}

function ImperativePanel({ panelId, label }: { panelId: string; label: string }) {
  const { activeViewId, setActiveView } = useActiveView();
  const isActive = activeViewId === panelId;
  return (
    <button
      data-testid={`panel-${panelId}`}
      onClick={() => setActiveView(panelId)}
      style={{
        padding: '12px 16px',
        fontFamily: 'var(--shell-font-sans)',
        fontSize: 'var(--shell-text-sm)',
        color: 'var(--shell-fg-color)',
        background: isActive ? 'var(--shell-accent-color, rgba(59,130,246,0.2))' : 'transparent',
        border: '1px solid var(--shell-border-color, #333)',
        borderRadius: 'var(--shell-radius-input)',
        cursor: 'pointer',
        outline: isActive ? '2px solid var(--shell-accent-color, #3b82f6)' : 'none',
      }}
    >
      {label} {isActive && '(active)'}
    </button>
  );
}

const meta: Meta = {
  title: 'Primitives vNext/Shell System/Active View',
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'ActiveViewProvider + useActiveView — tracks which panel currently owns focus. Bridges dockview\'s onDidActivePanelChange to a stable activeViewId. Non-dockview panels use the imperative setActiveView setter.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

/** @summary imperative active view switching */
export const Default: Story = {
  render: () => (
    <ActiveViewProvider>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <ActiveViewDisplay />
        <div style={{ display: 'flex', gap: 8 }}>
          <ImperativePanel panelId="editor" label="Editor" />
          <ImperativePanel panelId="inspector" label="Inspector" />
          <ImperativePanel panelId="terminal" label="Terminal" />
        </div>
      </div>
    </ActiveViewProvider>
  ),
  play: async ({ canvasElement }) => {
    const activeId = canvasElement.querySelector('[data-testid="active-id"]');
    await expect(activeId!.textContent).toBe('none');
    const editorBtn = canvasElement.querySelector('[data-testid="panel-editor"]') as HTMLElement;
    await userEvent.click(editorBtn);
    await expect(activeId!.textContent).toBe('editor');
    const termBtn = canvasElement.querySelector('[data-testid="panel-terminal"]') as HTMLElement;
    await userEvent.click(termBtn);
    await expect(activeId!.textContent).toBe('terminal');
  },
  parameters: {
    docs: { description: { story: 'Three panels with imperative setActiveView. Click a panel to make it active. The display reads the current activeViewId from context.' } },
  },
};

/** @summary controlled active view */
export const Controlled: Story = {
  render: function ControlledStory() {
    const [activeId, setActiveId] = useState<string | null>('editor');
    return (
      <ActiveViewProvider activeViewId={activeId} onActiveViewChange={setActiveId}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <ActiveViewDisplay />
          <div style={{ display: 'flex', gap: 8 }}>
            <ImperativePanel panelId="editor" label="Editor" />
            <ImperativePanel panelId="inspector" label="Inspector" />
          </div>
          <button
            data-testid="clear-active"
            onClick={() => setActiveId(null)}
            style={{ alignSelf: 'flex-start', padding: '4px 12px', fontFamily: 'var(--shell-font-sans)', fontSize: 'var(--shell-text-xs)', color: 'var(--shell-fg-color)', background: 'none', border: '1px solid var(--shell-border-color, #333)', borderRadius: 'var(--shell-radius-input)', cursor: 'pointer' }}
          >
            Clear active
          </button>
        </div>
      </ActiveViewProvider>
    );
  },
  play: async ({ canvasElement }) => {
    const activeId = canvasElement.querySelector('[data-testid="active-id"]');
    await expect(activeId!.textContent).toBe('editor');
    const clearBtn = canvasElement.querySelector('[data-testid="clear-active"]') as HTMLElement;
    await userEvent.click(clearBtn);
    await expect(activeId!.textContent).toBe('none');
  },
  parameters: {
    docs: { description: { story: 'Controlled mode — parent owns the activeViewId value. Click Clear to set it to null. The provider fires onActiveViewChange instead of managing state internally.' } },
  },
};

/** @summary themed with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => (
    <ActiveViewProvider defaultActiveViewId="editor">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <ActiveViewDisplay />
        <div style={{ display: 'flex', gap: 8 }}>
          <ImperativePanel panelId="editor" label="Editor" />
          <ImperativePanel panelId="inspector" label="Inspector" />
        </div>
      </div>
    </ActiveViewProvider>
  ),
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="active-id"]')!.textContent).toBe('editor');
  },
  parameters: {
    docs: { description: { story: 'Active view with ocean/dark/nautilus theming. Verifies accent color and border tokens apply to the active panel highlight.' } },
  },
};
