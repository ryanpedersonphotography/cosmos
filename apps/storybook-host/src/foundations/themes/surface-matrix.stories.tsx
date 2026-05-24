import type { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';
import {
  styles,
  radiusTokens,
  sizingTokens,
  paddingTokens,
  typographyTokens,
} from './surface-matrix.fixtures';

function RadiusDemo({ token }: { token: { name: string; label: string } }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
      <div
        style={{
          width: 40,
          height: 24,
          borderRadius: `var(${token.name})`,
          background: 'var(--shell-accent-color)',
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: 10, fontFamily: 'var(--shell-font-mono)', opacity: 0.6 }}>
        {token.label}
      </span>
    </div>
  );
}

function SizeBar({ token }: { token: { name: string; label: string } }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
      <div
        style={{
          width: `var(${token.name})`,
          height: 12,
          borderRadius: 2,
          background: 'var(--shell-accent-soft)',
          flexShrink: 0,
          minWidth: 4,
        }}
      />
      <span style={{ fontSize: 10, fontFamily: 'var(--shell-font-mono)', opacity: 0.6 }}>
        {token.label}
      </span>
    </div>
  );
}

function TextSample({ token }: { token: { name: string; label: string } }) {
  return (
    <div style={{ marginBottom: 4 }}>
      <span style={{ fontSize: `var(${token.name})` }}>
        {token.label}
      </span>
    </div>
  );
}

function TokenSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.5, marginBottom: 6 }}>
        {title}
      </div>
      {children}
    </div>
  );
}

function StyleColumn({ style }: { style: string }) {
  return (
    <section
      className={`shell-theme-default shell-mode-dark shell-style-${style}`}
      style={{
        background: 'var(--shell-bg-1-color)',
        color: 'var(--shell-fg-color)',
        borderRadius: 8,
        padding: 16,
        border: '1px solid var(--shell-border-color)',
      }}
    >
      <header style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, textTransform: 'capitalize' }}>
        {style}
      </header>

      <TokenSection title="Radius">
        {radiusTokens.map((t) => <RadiusDemo key={t.name} token={t} />)}
      </TokenSection>

      <TokenSection title="Sizing">
        {sizingTokens.map((t) => <SizeBar key={t.name} token={t} />)}
      </TokenSection>

      <TokenSection title="Padding">
        {paddingTokens.map((t) => <SizeBar key={t.name} token={t} />)}
      </TokenSection>

      <TokenSection title="Typography">
        {typographyTokens.map((t) => <TextSample key={t.name} token={t} />)}
      </TokenSection>
    </section>
  );
}

function SurfaceMatrix() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${styles.length}, 1fr)`, gap: 16 }}>
      {styles.map((style) => (
        <StyleColumn key={style} style={style} />
      ))}
    </div>
  );
}

const meta: Meta = {
  title: 'Foundations/Themes/Surface Matrix',
  tags: ['stable'],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'stable' as const, layer: 'foundation' as const },
    docs: {
      description: {
        component: 'All 5 shell styles rendered simultaneously. Each column applies its own shell-style class to show radius, sizing, padding, and typography differences.',
      },
    },
  },
};
export default meta;

type Story = StoryObj;

export const Default: Story = {
  render: () => <SurfaceMatrix />,
  parameters: {
    docs: {
      description: {
        story: 'Visual comparison of all 5 style variants. Voyager is the balanced baseline; Nautilus is sharp+compact; Meadow is soft+open; Lantern is soft+compact; Observatory is sharp+open.',
      },
    },
  },
};
