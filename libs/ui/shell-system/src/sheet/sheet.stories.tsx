import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React from 'react';
import { useSheet, Sheet } from '@cosmos/shell-system';
import { sheetContent } from './sheet.fixtures';

function SheetDemo({ placement = 'right' }: { placement?: 'right' | 'left' | 'top' | 'bottom' }) {
  const sheet = useSheet();
  return (
    <>
      <button {...sheet.getTriggerProps()} data-testid="sheet-trigger">
        Open {placement} sheet
      </button>
      {sheet.open && (
        <Sheet
          {...sheet.getSheetProps()}
          placement={placement}
          backdropProps={sheet.getBackdropProps()}
          aria-label={sheetContent.title}
        >
          <div style={{ padding: 'var(--shell-space-16)', fontFamily: 'var(--shell-font-sans)', color: 'var(--shell-fg-color)' }}>
            <h2 style={{ fontSize: 'var(--shell-text-sm)', fontWeight: 600, margin: '0 0 var(--shell-space-8)' }}>
              {sheetContent.title}
            </h2>
            <p style={{ fontSize: 'var(--shell-text-xs)', opacity: 0.7, margin: '0 0 var(--shell-space-12)' }}>
              {sheetContent.description}
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--shell-space-4)' }}>
              {sheetContent.items.map((item) => (
                <li key={item}>
                  <button
                    data-testid={`pick-${item.toLowerCase().replace(/ /g, '-')}`}
                    onClick={sheet.hide}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: 'var(--shell-space-8)',
                      background: 'transparent',
                      border: '1px solid var(--shell-border-color)',
                      borderRadius: 'var(--shell-radius-input)',
                      color: 'var(--shell-fg-color)',
                      fontFamily: 'var(--shell-font-sans)',
                      fontSize: 'var(--shell-text-sm)',
                      cursor: 'pointer',
                    }}
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Sheet>
      )}
    </>
  );
}

const meta: Meta = {
  title: 'Primitives vNext/Shell System/Sheet',
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Sheet — edge-anchored slide-in overlay panel. Like Dialog but anchored to a viewport edge (right/left/top/bottom) instead of centered. Focus-trapped, backdrop-dismissible, Escape-to-close. Use for configuration drawers, inspector flyouts, and the ConfigurableSlot pattern.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

/** @summary right-placement sheet with trigger */
export const Default: Story = {
  render: () => <SheetDemo placement="right" />,
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('[data-testid="sheet-trigger"]') as HTMLElement;
    await userEvent.click(trigger);
    const sheet = document.querySelector('.shell-sheet');
    await expect(sheet).not.toBeNull();
    await expect(sheet!.getAttribute('role')).toBe('dialog');
    await expect(sheet!.getAttribute('aria-modal')).toBe('true');
    await expect(sheet!.getAttribute('data-placement')).toBe('right');
  },
  parameters: {
    docs: { description: { story: 'Default right-edge sheet. Click the trigger to open. Sheet slides in from the right with a backdrop. Focus is trapped inside. Escape or backdrop click closes.' } },
  },
};

/** @summary left-placement sheet */
export const LeftPlacement: Story = {
  render: () => <SheetDemo placement="left" />,
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('[data-testid="sheet-trigger"]') as HTMLElement;
    await userEvent.click(trigger);
    const sheet = document.querySelector('.shell-sheet');
    await expect(sheet).not.toBeNull();
    await expect(sheet!.getAttribute('data-placement')).toBe('left');
  },
  parameters: {
    docs: { description: { story: 'Left-edge sheet. Slides in from the left — useful for navigation drawers or file tree overlays on narrow viewports.' } },
  },
};

/** @summary bottom-placement sheet */
export const BottomPlacement: Story = {
  render: () => <SheetDemo placement="bottom" />,
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('[data-testid="sheet-trigger"]') as HTMLElement;
    await userEvent.click(trigger);
    const sheet = document.querySelector('.shell-sheet');
    await expect(sheet).not.toBeNull();
    await expect(sheet!.getAttribute('data-placement')).toBe('bottom');
  },
  parameters: {
    docs: { description: { story: 'Bottom-edge sheet. Slides up from the bottom — useful for mobile-style action sheets or command palettes.' } },
  },
};

/** @summary escape key closes sheet */
export const CloseOnEscape: Story = {
  render: () => <SheetDemo placement="right" />,
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('[data-testid="sheet-trigger"]') as HTMLElement;
    await userEvent.click(trigger);
    await expect(document.querySelector('.shell-sheet')).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await expect(document.querySelector('.shell-sheet')).toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Escape dismisses the sheet. The Escape handler is bound on the sheet container (not window), so it does not conflict with useKeybinding global registrations.' } },
  },
};

/** @summary backdrop click closes sheet */
export const CloseOnBackdrop: Story = {
  render: () => <SheetDemo placement="right" />,
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('[data-testid="sheet-trigger"]') as HTMLElement;
    await userEvent.click(trigger);
    const backdrop = document.querySelector('.shell-sheet-backdrop') as HTMLElement;
    await expect(backdrop).not.toBeNull();
    await userEvent.click(backdrop);
    await expect(document.querySelector('.shell-sheet')).toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Clicking the backdrop closes the sheet. Set closeOnBackdropClick={false} for must-answer sheets where the user must pick an action inside.' } },
  },
};

/** @summary pseudo-states on trigger */
export const HandleStates: Story = {
  render: () => <SheetDemo placement="right" />,
  parameters: {
    pseudo: {
      hover: '[data-testid="sheet-trigger"]',
      focus: '[data-testid="sheet-trigger"]',
    },
    docs: { description: { story: 'Pseudo-states on the trigger button. Hover and focus styles for accessibility verification.' } },
  },
};

/** @summary ocean/dark/nautilus theming */
export const Themed: Story = {
  render: () => <SheetDemo placement="right" />,
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('[data-testid="sheet-trigger"]') as HTMLElement;
    await userEvent.click(trigger);
    await expect(document.querySelector('.shell-sheet')).not.toBeNull();
  },
  parameters: {
    docs: { description: { story: 'Sheet with ocean/dark/nautilus theming. Verifies backdrop alpha, surface color, border, and text tokens cascade correctly into the overlay.' } },
  },
};
