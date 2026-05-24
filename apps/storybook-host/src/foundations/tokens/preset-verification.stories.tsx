import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import React from 'react';

function PresetVerificationPanel() {
  return (
    <div
      data-testid="preset-root"
      style={{
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        fontFamily: 'var(--shell-font-sans)',
      }}
    >
      <div
        data-testid="preset-surface"
        style={{
          background: 'var(--shell-bg-2-color)',
          color: 'var(--shell-fg-color)',
          border: '1px solid var(--shell-border-color)',
          borderRadius: 'var(--shell-radius-surface)',
          padding: 16,
        }}
      >
        <h3 style={{ margin: '0 0 8px', fontSize: 'var(--shell-text-lg)' }}>
          Surface (bg-2)
        </h3>
        <p style={{ margin: 0, fontSize: 'var(--shell-text-md)', opacity: 0.7 }}>
          This panel uses the default surface, text, and border tokens. Switch
          theme/mode/style in the toolbar to verify the cascade.
        </p>
      </div>

      <div
        data-testid="preset-accent"
        style={{
          background: 'var(--shell-accent-color)',
          color: 'var(--shell-accent-color)',
          borderRadius: 'var(--shell-radius-input)',
          padding: '8px 16px',
          fontSize: 'var(--shell-text-sm)',
          fontWeight: 600,
          display: 'inline-block',
          alignSelf: 'flex-start',
        }}
      >
        Accent button
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {(['--shell-bg-0-color', '--shell-bg-1-color', '--shell-bg-2-color', '--shell-bg-3-color', '--shell-bg-4-color'] as const).map((token) => (
          <div
            key={token}
            data-testid={`preset-${token.replace(/--shell-/, '').replace(/-color$/, '')}`}
            style={{
              width: 48,
              height: 48,
              borderRadius: 4,
              background: `var(${token})`,
              border: '1px solid var(--shell-border-color)',
            }}
            title={token}
          />
        ))}
      </div>
    </div>
  );
}

const meta: Meta = {
  title: 'Foundations/Tokens/Preset Verification',
  tags: ['stable'],
  parameters: {
    cosmos: { status: 'stable' as const, layer: 'foundation' as const },
    docs: {
      description: {
        component: 'Verifies the token cascade works end-to-end through the Storybook globals decorator. The play function asserts computed styles from the active theme.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <PresetVerificationPanel />,
  play: async ({ canvasElement }) => {
    const surface = canvasElement.querySelector('[data-testid="preset-surface"]') as HTMLElement;
    const accent = canvasElement.querySelector('[data-testid="preset-accent"]') as HTMLElement;

    const surfaceStyle = getComputedStyle(surface);
    const accentStyle = getComputedStyle(accent);

    await expect(surfaceStyle.backgroundColor).not.toBe('');
    await expect(surfaceStyle.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    await expect(surfaceStyle.color).not.toBe('');
    await expect(surfaceStyle.borderColor).not.toBe('');

    await expect(accentStyle.backgroundColor).not.toBe('');
    await expect(accentStyle.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    await expect(accentStyle.color).not.toBe('');
  },
  parameters: {
    docs: {
      description: {
        story: 'Asserts that token CSS custom properties resolve to real values through the Storybook decorator. If this fails, the token cascade is broken.',
      },
    },
  },
};
