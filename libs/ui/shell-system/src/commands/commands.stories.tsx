import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React, { useState, useCallback, useEffect } from 'react';
import {
  CommandRegistryProvider,
  createCommandRegistry,
  useCommandRegistry,
  CommandContributor,
} from '@cosmos/shell-system';
import { mockCommands } from './commands.fixtures';

function CommandRegistryHarness() {
  const { commands, run } = useCommandRegistry();
  const [log, setLog] = useState<string[]>([]);
  const commandList = Object.values(commands);

  return (
    <div style={{ fontFamily: 'var(--shell-font-sans)', fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)' }}>
      <div style={{ marginBottom: 12 }}>
        <strong>Registered commands ({commandList.length}):</strong>
        <ul style={{ margin: '4px 0', paddingLeft: 20 }}>
          {commandList.map((cmd) => (
            <li key={cmd.id} data-testid={`cmd-${cmd.id}`}>
              {cmd.title} {cmd.shortcut && <code style={{ opacity: 0.5 }}>({cmd.shortcut})</code>}
              <button
                onClick={() => { run(cmd.id); setLog((l) => [...l, cmd.id]); }}
                style={{ marginLeft: 8, fontSize: 'var(--shell-text-xs)' }}
                data-testid={`run-${cmd.id}`}
              >
                Run
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div data-testid="execution-log" style={{ opacity: 0.6 }}>
        Execution log: {log.length === 0 ? '(empty)' : log.join(' → ')}
      </div>
    </div>
  );
}

function CommandContributorHarness() {
  const { commands } = useCommandRegistry();
  const [contributed, setContributed] = useState(false);

  return (
    <div style={{ fontFamily: 'var(--shell-font-sans)', fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)' }}>
      <button onClick={() => setContributed(true)} data-testid="contribute-btn" disabled={contributed}>
        {contributed ? 'Contributed' : 'Contribute command'}
      </button>
      {contributed && (
        <CommandContributor command={contributedCommand} />
      )}
      <div data-testid="command-count" style={{ marginTop: 8, opacity: 0.6 }}>
        Commands: {Object.keys(commands).length}
      </div>
    </div>
  );
}

const contributedCommand = {
  id: 'dynamic.hello',
  title: 'Hello World',
  run: () => {},
};

const baseRegistry = createCommandRegistry({
  commands: mockCommands.map((cmd) => ({
    ...cmd,
    run: () => {},
  })),
});

const meta: Meta = {
  title: 'Primitives vNext/Shell System/Commands',
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <CommandRegistryProvider initialRegistry={baseRegistry}>
        <Story />
      </CommandRegistryProvider>
    ),
  ],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component: 'Command registry system for the shell. Commands are registered via createCommandRegistry (built-ins) or CommandContributor (declarative). useCommandRegistry provides access to register, unregister, and run commands.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

/** @summary registered commands with execution log */
export const RegisteredCommands: Story = {
  render: () => <CommandRegistryHarness />,
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('cmd-file.save')).toBeInTheDocument();
    await expect(canvas.getByTestId('cmd-edit.undo')).toBeInTheDocument();
  },
  parameters: {
    docs: { description: { story: 'Lists all registered commands with Run buttons. Click Run to execute and log the command ID.' } },
  },
};

/** @summary execute a command and verify log */
export const ExecuteCommand: Story = {
  render: () => <CommandRegistryHarness />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('run-file.save'));
    const log = canvas.getByTestId('execution-log');
    await expect(log.textContent).toContain('file.save');
  },
  parameters: {
    docs: { description: { story: 'Executes the Save File command and asserts the execution log updates.' } },
  },
};

/** @summary declarative command contribution */
export const Contributor: Story = {
  render: () => <CommandContributorHarness />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('contribute-btn'));
  },
  parameters: {
    docs: { description: { story: 'CommandContributor adds a command declaratively when mounted. Click the button to contribute a dynamic command.' } },
  },
};

/** @summary themed commands with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => <CommandRegistryHarness />,
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to command list text.' } },
  },
};
