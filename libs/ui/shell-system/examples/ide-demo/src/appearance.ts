export type AppearanceTheme = 'default' | 'ocean';
export type AppearanceStyle = 'voyager' | 'nautilus' | 'meadow' | 'observatory' | 'lantern';
export type AppearanceMode = 'dark' | 'light';

export interface Appearance {
  theme: AppearanceTheme;
  style: AppearanceStyle;
  mode: AppearanceMode;
}

export interface AppearanceOption<T extends string> {
  id: T;
  label: string;
  className: string;
}

export const APPEARANCE_THEMES = [
  { id: 'default', label: 'Default', className: 'shell-theme-default' },
  { id: 'ocean', label: 'Ocean', className: 'shell-theme-ocean' },
] as const satisfies readonly AppearanceOption<AppearanceTheme>[];

// Voyager applies the explicit `shell-style-voyager` class. Keeping the
// class required prevents the demo from drifting back to an implicit style
// baseline.
export const APPEARANCE_STYLES = [
  { id: 'voyager', label: 'Voyager', className: 'shell-style-voyager' },
  { id: 'nautilus', label: 'Nautilus', className: 'shell-style-nautilus' },
  { id: 'meadow', label: 'Meadow', className: 'shell-style-meadow' },
  { id: 'observatory', label: 'Observatory', className: 'shell-style-observatory' },
  { id: 'lantern', label: 'Lantern', className: 'shell-style-lantern' },
] as const satisfies readonly AppearanceOption<AppearanceStyle>[];

export const APPEARANCE_MODES = [
  { id: 'dark', label: 'Dark', className: 'shell-mode-dark' },
  { id: 'light', label: 'Light', className: 'shell-mode-light' },
] as const satisfies readonly AppearanceOption<AppearanceMode>[];

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'default',
  style: 'voyager',
  mode: 'dark',
};

function classNameFor<T extends string>(options: readonly AppearanceOption<T>[], id: T): string {
  const option = options.find((item) => item.id === id);
  if (!option) throw new Error(`Unknown appearance option: ${id}`);
  return option.className;
}

export function getAppearanceClassName(appearance: Appearance): string {
  return [
    classNameFor(APPEARANCE_THEMES, appearance.theme),
    classNameFor(APPEARANCE_STYLES, appearance.style),
    classNameFor(APPEARANCE_MODES, appearance.mode),
  ].join(' ');
}
