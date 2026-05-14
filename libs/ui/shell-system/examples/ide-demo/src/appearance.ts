export type AppearanceTheme = 'default' | 'ocean';
export type AppearanceStyle = 'default' | 'manhattan' | 'soho';
export type AppearanceMode = 'dark' | 'light';

export interface Appearance {
  theme: AppearanceTheme;
  style: AppearanceStyle;
  mode: AppearanceMode;
}

export interface AppearanceOption<T extends string> {
  id: T;
  label: string;
  className?: string;
}

export const APPEARANCE_THEMES = [
  { id: 'default', label: 'Default', className: undefined },
  { id: 'ocean', label: 'Ocean', className: 'shell-theme-ocean' },
] as const satisfies readonly AppearanceOption<AppearanceTheme>[];

export const APPEARANCE_STYLES = [
  { id: 'default', label: 'Default', className: undefined },
  { id: 'manhattan', label: 'Manhattan', className: 'shell-style-manhattan' },
  { id: 'soho', label: 'SoHo', className: 'shell-style-soho' },
] as const satisfies readonly AppearanceOption<AppearanceStyle>[];

export const APPEARANCE_MODES = [
  { id: 'dark', label: 'Dark', className: undefined },
  { id: 'light', label: 'Light', className: 'shell-light' },
] as const satisfies readonly AppearanceOption<AppearanceMode>[];

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'default',
  style: 'default',
  mode: 'dark',
};

export function getAppearanceClassName(appearance: Appearance): string {
  return [
    APPEARANCE_THEMES.find((item) => item.id === appearance.theme)?.className,
    APPEARANCE_STYLES.find((item) => item.id === appearance.style)?.className,
    APPEARANCE_MODES.find((item) => item.id === appearance.mode)?.className,
  ]
    .filter(Boolean)
    .join(' ');
}
