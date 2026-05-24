import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React, { useState } from 'react';
import {
  CommandRegistryProvider,
  createCommandRegistry,
  useCommandRegistry,
  useKeybinding,
} from '@cosmos/shell-system';
import { mockKeybindings } from './keybindings.fixtures';

function KeybindingHarness() {
  const { register, run } = useCommandRegistry();
  const [lastFired, setLastFired] = useState<string>('(none)');
  const [fireCount, setFireCount] = useState(0);

  React.useEffect(() => {
    const cleanups = mockKeybindings.map((kb) =>
      register({
        id: kb.command,
        title: kb.label,
        shortcut: kb.key,
        run: () => {
          setLastFired(kb.command);
          setFireCount((c) => c + 1);
        },
      })
    );
    return () => cleanups.forEach((c) => c());
  }, [register]);

  mockKeybindings.forEach((kb) => {
    useKeybinding({ key: kb.key, command: kb.command });
  });

  return (
    <div style={{ fontFamily: 'var(--shell-font-sans)', fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)' }}>
      <div style={{ marginBottom: 12 }}>
        <strong>Active keybindings:</strong>
        <ul style={{ margin: '4px 0', paddingLeft: 20 }}>
          {mockKeybindings.map((kb) => (
            <li key={kb.key} data-testid={`kb-${kb.command}`}>
              <code>{kb.key}</code> → {kb.label}
            </li>
          ))}
        </ul>
      </div>
      <div data-testid="last-fired" style={{ opacity: 0.6 }}>
        Last fired: {lastFired}
      </div>
      <div data-testid="fire-count" style={{ opacity: 0.6 }}>
        Fire count: {fireCount}
      </div>
      <p style={{ marginTop: 12, fontSize: 'var(--shell-text-xs)', opacity: 0.4 }}>
        Press a keyboard shortcut to see it fire. Focus must be on this panel (click here first).
      </p>
    </div>
  );
}

const emptyRegistry = createCommandRegistry({ commands: [] });

const meta: Meta = {
  title: 'Primitives vNext/Shell System/Keybindings',
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={emptyRegistry}>
        <Story />
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component: 'Keyboard shortcut binding system. useKeybinding wires a key combo to a registered command. Requires CommandRegistryProvider context. Supports when predicates and preventDefault control.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

/** @summary registered keybindings with fire log */
export const RegisteredKeybindings: Story = {
  render: () => <KeybindingHarness />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-testid="kb-file.save"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-testid="kb-edit.undo"]')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Lists all active keybindings with their mapped commands. Press a shortcut to see the last-fired command update.' } },
  },
};

/** @summary trigger command via keyboard shortcut */
export const TriggerViaKeyboard: Story = {
  render: () => <KeybindingHarness />,
  parameters: {
    docs: { description: { story: 'Press Cmd+S, Cmd+Z, or Cmd+B to trigger the mapped command. The fire count and last-fired display update on each keypress.' } },
  },
};

/** @summary themed keybindings with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => <KeybindingHarness />,
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to keybinding display text.' } },
  },
};
