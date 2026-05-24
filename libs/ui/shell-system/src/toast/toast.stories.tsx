import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React from 'react';
import { Toaster, useToast, Toolbar } from '@cosmos/shell-system';
import { toastMessages } from './toast.fixtures';

const meta: Meta<typeof Toaster> = {
  title: 'Primitives vNext/Shell System/Toast',
  component: Toaster,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Async feedback system with push/dismiss/clear. Uses the useToast hook for state management and Toaster as the outlet. Supports info, warning, and error levels with aria-live politeness.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Toaster>;

/** @summary push info/warning/error toasts */
export const Default: Story = {
  render: () => {
    const { push } = useToast();
    return (
      <div>
        <Toolbar>
          <Toolbar.Item onClick={() => push({ ...toastMessages.info })} data-testid="push-info">Info</Toolbar.Item>
          <Toolbar.Item onClick={() => push({ ...toastMessages.warning, level: 'warning' })} data-testid="push-warning">Warning</Toolbar.Item>
          <Toolbar.Item onClick={() => push({ ...toastMessages.error, level: 'error' })} data-testid="push-error">Error</Toolbar.Item>
        </Toolbar>
        <Toaster data-testid="toaster" />
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByTestId('push-info'));
  },
  parameters: {
    docs: { description: { story: 'Push info, warning, and error toasts via toolbar buttons. The toaster outlet renders the queue with aria-live.' } },
  },
};

/** @summary all three levels visible simultaneously */
export const AllLevels: Story = {
  render: () => {
    const { push } = useToast();
    React.useEffect(() => {
      push({ ...toastMessages.info });
      push({ ...toastMessages.warning, level: 'warning' });
      push({ ...toastMessages.error, level: 'error' });
    }, [push]);
    return <Toaster data-testid="toaster" />;
  },
  parameters: {
    docs: { description: { story: 'All three toast levels (info, warning, error) visible at once. Shows the visual differentiation between levels.' } },
  },
};

/** @summary toast with title and description */
export const WithDescription: Story = {
  render: () => {
    const { push } = useToast();
    React.useEffect(() => {
      push({ title: 'File saved', description: 'world-builder.cosmos has been saved to disk.' });
    }, [push]);
    return <Toaster data-testid="toaster" />;
  },
  parameters: {
    docs: { description: { story: 'Toast with both title and description. The description provides additional context below the title.' } },
  },
};

/** @summary themed toast with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => {
    const { push } = useToast();
    return (
      <div>
        <Toolbar>
          <Toolbar.Item onClick={() => push({ ...toastMessages.info })} data-testid="push-info">Push Toast</Toolbar.Item>
        </Toolbar>
        <Toaster data-testid="toaster" />
      </div>
    );
  },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to toast surface, text, and level indicators.' } },
  },
};
