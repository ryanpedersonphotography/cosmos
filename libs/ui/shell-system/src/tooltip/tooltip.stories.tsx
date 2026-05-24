import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import React from 'react';
import { Tooltip, useTooltip } from '@cosmos/shell-system';
import { placements, tooltipContent } from './tooltip.fixtures';

const meta: Meta<typeof Tooltip> = {
  title: 'Primitives vNext/Shell System/Tooltip',
  component: Tooltip,
  tags: ['candidate', '!autodocs'],
  parameters: {
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Hover/focus-triggered tooltip with anchored positioning. Uses the useTooltip hook for state management. Supports top/right/bottom/left placement. Escape dismisses.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Tooltip>;

/** @summary tooltip with top placement */
export const Default: Story = {
  render: () => {
    const tooltip = useTooltip({ placement: 'top', showDelayMs: 0 });
    return (
      <div style={{ padding: 80, display: 'flex', justifyContent: 'center' }}>
        <button {...tooltip.getTriggerProps()} data-testid="tooltip-trigger">Hover me</button>
        {tooltip.open && <Tooltip {...tooltip.getTooltipProps()} data-testid="tooltip-content">{tooltipContent}</Tooltip>}
      </div>
    );
  },
  play: async ({ canvas }) => {
    const trigger = canvas.getByTestId('tooltip-trigger');
    await userEvent.hover(trigger);
    await expect(canvas.getByTestId('tooltip-content')).toBeInTheDocument();
    await userEvent.unhover(trigger);
  },
  parameters: {
    docs: { description: { story: 'Default tooltip with top placement and zero delay for testability. Hover the button to see the tooltip.' } },
  },
};

/** @summary all four placements displayed */
export const AllPlacements: Story = {
  render: () => (
    <div style={{ padding: 80, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 48, justifyItems: 'center' }}>
      {placements.map((placement) => {
        const TooltipCell = () => {
          const tooltip = useTooltip({ placement, showDelayMs: 0 });
          return (
            <div key={placement}>
              <button {...tooltip.getTriggerProps()} data-testid={`trigger-${placement}`}>{placement}</button>
              {tooltip.open && <Tooltip {...tooltip.getTooltipProps()} data-testid={`tooltip-${placement}`}>{tooltipContent}</Tooltip>}
            </div>
          );
        };
        return <TooltipCell key={placement} />;
      })}
    </div>
  ),
  parameters: {
    docs: { description: { story: 'All four tooltip placements (top, right, bottom, left) side by side. Hover each button to compare positioning.' } },
  },
};

/** @summary instant tooltip with zero delay */
export const CustomDelay: Story = {
  render: () => {
    const tooltip = useTooltip({ placement: 'bottom', showDelayMs: 0, hideDelayMs: 0 });
    return (
      <div style={{ padding: 80, display: 'flex', justifyContent: 'center' }}>
        <button {...tooltip.getTriggerProps()} data-testid="tooltip-trigger">Instant tooltip</button>
        {tooltip.open && <Tooltip {...tooltip.getTooltipProps()} data-testid="tooltip-content">No delay!</Tooltip>}
      </div>
    );
  },
  parameters: {
    docs: { description: { story: 'Tooltip with zero show/hide delay. Appears and disappears instantly on hover.' } },
  },
};

/** @summary themed tooltip with ocean/dark/nautilus */
export const Themed: Story = {
  render: () => {
    const tooltip = useTooltip({ placement: 'top', showDelayMs: 0 });
    return (
      <div style={{ padding: 80, display: 'flex', justifyContent: 'center' }}>
        <button {...tooltip.getTriggerProps()} data-testid="tooltip-trigger">Themed tooltip</button>
        {tooltip.open && <Tooltip {...tooltip.getTooltipProps()} data-testid="tooltip-content">{tooltipContent}</Tooltip>}
      </div>
    );
  },
  globals: { theme: 'ocean', mode: 'dark', style: 'nautilus' },
  parameters: {
    docs: { description: { story: 'Pinned to ocean/dark/nautilus to verify shell tokens apply to tooltip surface and text.' } },
  },
};
