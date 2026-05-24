import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';
import {
  themes,
  modes,
  surfaceTokens,
  textTokens,
  borderTokens,
  accentTokens,
  statusTokens,
} from './theme-matrix.fixtures';

function Swatch({ token, size = 48 }: { token: { name: string; label: string }; size?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
      <div
        style={{
          width: size,
          height: 24,
          borderRadius: 4,
          background: `var(${token.name})`,
          border: '1px solid rgba(128,128,128,0.2)',
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: 11, fontFamily: 'var(--shell-font-mono)', opacity: 0.7 }}>
        {token.label}
      </span>
    </div>
  );
}

function TokenGroup({ title, tokens }: { title: string; tokens: ReadonlyArray<{ name: string; label: string }> }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.5, marginBottom: 6 }}>
        {title}
      </div>
      {tokens.map((t) => (
        <Swatch key={t.name} token={t} />
      ))}
    </div>
  );
}

function ThemeCell({ theme, mode }: { theme: string; mode: string }) {
  return (
    <section
      className={`shell-theme-${theme} shell-mode-${mode} shell-style-voyager`}
      style={{
        background: 'var(--shell-bg-0-color)',
        color: 'var(--shell-fg-color)',
        borderRadius: 8,
        padding: 16,
        border: '1px solid var(--shell-border-color)',
      }}
    >
      <header style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
        {theme} / {mode}
      </header>
      <TokenGroup title="Surfaces" tokens={surfaceTokens} />
      <TokenGroup title="Text" tokens={textTokens} />
      <TokenGroup title="Borders" tokens={borderTokens} />
      <TokenGroup title="Accent" tokens={accentTokens} />
      <TokenGroup title="Status" tokens={statusTokens} />
    </section>
  );
}

function ThemeMatrix() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
      {themes.flatMap((theme) =>
        modes.map((mode) => (
          <ThemeCell key={`${theme}-${mode}`} theme={theme} mode={mode} />
        ))
      )}
    </div>
  );
}

const meta: Meta = {
  title: 'Foundations/Themes/Matrix',
  tags: ['stable'],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'stable' as const, layer: 'foundation' as const },
    docs: {
      description: {
        component: 'All theme x mode combinations rendered simultaneously. Each cell applies its own shell-theme and shell-mode classes to show the full color token surface.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <ThemeMatrix />,
  parameters: {
    docs: {
      description: {
        story: 'Visual comparison of all 4 theme x mode combinations. Use this to verify color tokens are distinct and accessible across themes.',
      },
    },
  },
};
