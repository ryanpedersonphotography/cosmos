export const themes = ['default', 'ocean'] as const;
export const modes = ['dark', 'light'] as const;

export const surfaceTokens = [
  { name: '--shell-bg-0-color', label: 'bg-0 (app)' },
  { name: '--shell-bg-1-color', label: 'bg-1 (recessed)' },
  { name: '--shell-bg-2-color', label: 'bg-2 (default)' },
  { name: '--shell-bg-3-color', label: 'bg-3 (raised)' },
  { name: '--shell-bg-4-color', label: 'bg-4 (elevated)' },
] as const;

export const textTokens = [
  { name: '--shell-fg-color', label: 'fg' },
  { name: '--shell-fg-muted', label: 'fg-muted' },
  { name: '--shell-fg-dim', label: 'fg-dim' },
  { name: '--shell-fg-faint', label: 'fg-faint' },
] as const;

export const borderTokens = [
  { name: '--shell-border-color', label: 'border' },
  { name: '--shell-border-strong-color', label: 'border-strong' },
  { name: '--shell-border-bright-color', label: 'border-bright' },
] as const;

export const accentTokens = [
  { name: '--shell-accent-color', label: 'accent' },
  { name: '--shell-accent-soft', label: 'accent-soft' },
  { name: '--shell-accent-line', label: 'accent-line' },
] as const;

export const statusTokens = [
  { name: '--shell-status-info-color', label: 'info' },
  { name: '--shell-status-ok-color', label: 'ok' },
  { name: '--shell-status-warn-color', label: 'warn' },
  { name: '--shell-status-err-color', label: 'err' },
] as const;
