import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React from 'react';
import { Reveal, useDisclosure } from '@cosmos/shell-system';
import { mountPolicies, disclosureContent } from './disclosure.fixtures';

const meta: Meta<typeof Reveal> = {
  title: 'Primitives vNext/Shell System/Disclosure',
  component: Reveal,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Show/hide content area using the useDisclosure hook and Reveal outlet. Supports three mount policies: lazy (mount once, keep in DOM), always (always in DOM, hidden via CSS), unmount (removed from DOM when closed).',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Reveal>;

/** @summary toggle content visibility */
export const Default: Story = {
  render: () => {
    const disclosure = useDisclosure();
    return (
      <div>
        <button {...disclosure.getTriggerProps()} data-testid="disclosure-trigger">
          {disclosure.open ? 'Hide' : 'Show'} Content
        </button>
        <Reveal open={disclosure.open} mountPolicy="lazy">
          <div data-testid="disclosure-content" style={{ padding: 16, marginTop: 8, border: '1px solid var(--shell-border-color)', borderRadius: 'var(--shell-radius-surface)' }}>
            {disclosureContent}
          </div>
        </Reveal>
      </div>
    );
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('disclosure-trigger');
    await userEvent.click(trigger);
    await expect(canvas.getByTestId('disclosure-content')).toBeInTheDocument();
    await userEvent.click(trigger);
  },
  parameters: {
    docs: { description: { story: 'Basic disclosure toggle. Click the button to show/hide content. Uses lazy mount policy by default.' } },
  },
};

/** @summary all three mount policies side by side */
export const MountPolicies: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      {mountPolicies.map((policy) => {
        const Cell = () => {
          const d = useDisclosure();
          return (
            <div key={policy}>
              <button {...d.getTriggerProps()} data-testid={`trigger-${policy}`}>{policy}</button>
              <Reveal open={d.open} mountPolicy={policy}>
                <p data-testid={`content-${policy}`} style={{ padding: 8, border: '1px solid var(--shell-border-color)', borderRadius: 'var(--shell-radius-surface)', marginTop: 8 }}>
                  {policy}: {disclosureContent}
                </p>
              </Reveal>
            </div>
          );
        };
        return <Cell key={policy} />;
      })}
    </div>
  ),
  parameters: {
    docs: { description: { story: 'Three disclosures demonstrating lazy (mount once), always (always in DOM), and unmount (removed when closed) policies.' } },
  },
};

/** @summary disclosure starts open */
export const DefaultOpen: Story = {
  render: () => {
    const disclosure = useDisclosure({ defaultOpen: true });
    return (
      <div>
        <button {...disclosure.getTriggerProps()} data-testid="disclosure-trigger">
          {disclosure.open ? 'Hide' : 'Show'} Content
        </button>
        <Reveal open={disclosure.open} mountPolicy="lazy">
          <div data-testid="disclosure-content" style={{ padding: 16, marginTop: 8, border: '1px solid var(--shell-border-color)', borderRadius: 'var(--shell-radius-surface)' }}>
            Content visible on initial render.
          </div>
        </Reveal>
      </div>
    );
  },
  parameters: {
    docs: { description: { story: 'Disclosure initialized with defaultOpen: true. Content is visible on first render without user interaction.' } },
  },
};

/** @summary themed disclosure with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => {
    const disclosure = useDisclosure({ defaultOpen: true });
    return (
      <div>
        <button {...disclosure.getTriggerProps()} data-testid="disclosure-trigger">Toggle</button>
        <Reveal open={disclosure.open} mountPolicy="lazy">
          <div data-testid="disclosure-content" style={{ padding: 16, marginTop: 8, border: '1px solid var(--shell-border-color)', borderRadius: 'var(--shell-radius-surface)' }}>
            Themed disclosure content.
          </div>
        </Reveal>
      </div>
    );
  },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to disclosure content borders and surfaces.' } },
  },
};
