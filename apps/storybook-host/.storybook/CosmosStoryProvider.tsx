import React from 'react';

interface CosmosStoryProviderProps {
  appContext: string;
  theme: string;
  mode: string;
  style: string;
  children: React.ReactNode;
}

export function CosmosStoryProvider({
  appContext,
  theme,
  mode,
  style,
  children,
}: CosmosStoryProviderProps) {
  const className = [
    `shell-theme-${theme}`,
    `shell-mode-${mode}`,
    `shell-style-${style}`,
    `shell-app-${appContext}`,
  ].join(' ');

  return (
    <div
      className={className}
      style={{
        minHeight: '100vh',
        background: 'var(--shell-bg-0-color, Canvas)',
        color: 'var(--shell-fg-color, CanvasText)',
        padding: 'var(--storybook-story-padding, 16px)',
      }}
    >
      {children}
    </div>
  );
}
