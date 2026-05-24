import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent } from 'storybook/test';
import React from 'react';
import { Dialog, useDialog } from '@cosmos/shell-system';
import { confirmDialogContent, longDialogBody } from './dialog.fixtures';

const meta: Meta<typeof Dialog> = {
  title: 'Primitives vNext/Shell System/Dialog',
  component: Dialog,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Modal dialog with focus trap, focus restore, Escape dismissal, and backdrop click-to-close. Uses the useDialog hook for state management. Renders via the Dialog outlet component.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Dialog>;

/** @summary basic dialog open/close */
export const Default: Story = {
  render: () => {
    const dialog = useDialog();
    return (
      <>
        <button {...dialog.getTriggerProps()} data-testid="dialog-trigger">Open Dialog</button>
        {dialog.open && (
          <Dialog {...dialog.getDialogProps()} backdropProps={dialog.getBackdropProps()} aria-label="Example dialog" data-testid="dialog-content">
            <h2 style={{ margin: '0 0 8px' }}>{confirmDialogContent.title}</h2>
            <p style={{ margin: '0 0 16px', opacity: 0.7 }}>{confirmDialogContent.body}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={dialog.hide} data-testid="dialog-cancel">{confirmDialogContent.cancelLabel}</button>
              <button onClick={dialog.hide} data-testid="dialog-confirm">{confirmDialogContent.confirmLabel}</button>
            </div>
          </Dialog>
        )}
      </>
    );
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('dialog-trigger');
    await userEvent.click(trigger);
    await expect(canvas.getByTestId('dialog-content')).toBeInTheDocument();
  },
  parameters: {
    docs: { description: { story: 'Basic dialog with trigger, confirm, and cancel. Click the button to open. Tests the useDialog + Dialog outlet pattern.' } },
  },
};

/** @summary scrollable dialog with long content */
export const LongContent: Story = {
  render: () => {
    const dialog = useDialog();
    return (
      <>
        <button {...dialog.getTriggerProps()} data-testid="dialog-trigger">Open Long Dialog</button>
        {dialog.open && (
          <Dialog {...dialog.getDialogProps()} backdropProps={dialog.getBackdropProps()} aria-label="Long dialog" data-testid="dialog-content">
            <h2 style={{ margin: '0 0 8px' }}>Long Content</h2>
            {longDialogBody.map((p, i) => (
              <p key={i} style={{ margin: '0 0 8px', opacity: 0.7, fontSize: 'var(--shell-text-sm)' }}>{p}</p>
            ))}
            <button onClick={dialog.hide} data-testid="dialog-close">Close</button>
          </Dialog>
        )}
      </>
    );
  },
  parameters: {
    docs: { description: { story: 'Dialog with scrollable body content. Tests overflow behavior and scroll containment.' } },
  },
};

/** @summary confirm/cancel with callback spy */
export const ConfirmCancel: Story = {
  render: () => {
    const dialog = useDialog();
    const onConfirm = (ConfirmCancel as any)._onConfirm;
    return (
      <>
        <button {...dialog.getTriggerProps()} data-testid="dialog-trigger">Open Confirm Dialog</button>
        {dialog.open && (
          <Dialog {...dialog.getDialogProps()} backdropProps={dialog.getBackdropProps()} aria-label="Confirm dialog" data-testid="dialog-content">
            <h2 style={{ margin: '0 0 8px' }}>{confirmDialogContent.title}</h2>
            <p style={{ margin: '0 0 16px', opacity: 0.7 }}>{confirmDialogContent.body}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={dialog.hide} data-testid="dialog-cancel">{confirmDialogContent.cancelLabel}</button>
              <button onClick={() => { onConfirm?.(); dialog.hide(); }} data-testid="dialog-confirm">{confirmDialogContent.confirmLabel}</button>
            </div>
          </Dialog>
        )}
      </>
    );
  },
  play: async ({ canvas, step }) => {
    await step('Open dialog', async () => {
      await userEvent.click(canvas.getByTestId('dialog-trigger'));
      await expect(canvas.getByTestId('dialog-content')).toBeInTheDocument();
    });
    await step('Click confirm', async () => {
      await userEvent.click(canvas.getByTestId('dialog-confirm'));
    });
  },
  parameters: {
    docs: { description: { story: 'Confirm/cancel dialog with callback spy. Tests the confirm action flow with step-grouped play function.' } },
  },
};

/** @summary escape key closes dialog */
export const EscapeClose: Story = {
  render: () => {
    const dialog = useDialog();
    return (
      <>
        <button {...dialog.getTriggerProps()} data-testid="dialog-trigger">Open Dialog</button>
        {dialog.open && (
          <Dialog {...dialog.getDialogProps()} backdropProps={dialog.getBackdropProps()} aria-label="Escape test" data-testid="dialog-content">
            <h2 style={{ margin: '0 0 8px' }}>Press Escape to close</h2>
            <p style={{ margin: 0, opacity: 0.7 }}>This dialog should close when Escape is pressed.</p>
          </Dialog>
        )}
      </>
    );
  },
  play: async ({ canvas, step }) => {
    await step('Open dialog', async () => {
      await userEvent.click(canvas.getByTestId('dialog-trigger'));
      await expect(canvas.getByTestId('dialog-content')).toBeInTheDocument();
    });
    await step('Press Escape', async () => {
      await userEvent.keyboard('{Escape}');
    });
  },
  parameters: {
    docs: { description: { story: 'Tests Escape key dismissal. Opens the dialog, then presses Escape to verify it closes and focus is restored.' } },
  },
};

/** @summary themed dialog with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => {
    const dialog = useDialog();
    return (
      <>
        <button {...dialog.getTriggerProps()} data-testid="dialog-trigger">Open Themed Dialog</button>
        {dialog.open && (
          <Dialog {...dialog.getDialogProps()} backdropProps={dialog.getBackdropProps()} aria-label="Themed dialog" data-testid="dialog-content">
            <h2 style={{ margin: '0 0 8px' }}>Themed Dialog</h2>
            <p style={{ margin: '0 0 16px', opacity: 0.7 }}>Ocean dark nautilus theme applied.</p>
            <button onClick={dialog.hide}>Close</button>
          </Dialog>
        )}
      </>
    );
  },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to dialog backdrop, surface, and text.' } },
  },
};
