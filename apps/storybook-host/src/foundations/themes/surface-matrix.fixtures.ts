export const styles = ['voyager', 'nautilus', 'meadow', 'lantern', 'observatory'] as const;

export const radiusTokens = [
  { name: '--shell-radius-surface', label: 'surface' },
  { name: '--shell-radius-input', label: 'input' },
  { name: '--shell-radius-chip', label: 'chip' },
] as const;

export const sizingTokens = [
  { name: '--shell-size-header', label: 'header' },
  { name: '--shell-size-toolbar', label: 'toolbar' },
  { name: '--shell-size-toolbar-item', label: 'toolbar-item' },
  { name: '--shell-size-tab-height', label: 'tab-height' },
  { name: '--shell-size-icon', label: 'icon' },
] as const;

export const paddingTokens = [
  { name: '--shell-pad-xs', label: 'xs' },
  { name: '--shell-pad-sm', label: 'sm' },
  { name: '--shell-pad-md', label: 'md' },
  { name: '--shell-pad-lg', label: 'lg' },
  { name: '--shell-pad-xl', label: 'xl' },
] as const;

export const typographyTokens = [
  { name: '--shell-text-xs', label: 'text-xs' },
  { name: '--shell-text-sm', label: 'text-sm' },
  { name: '--shell-text-md', label: 'text-md' },
  { name: '--shell-text-lg', label: 'text-lg' },
] as const;
