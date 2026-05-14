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
  className?: string;
}

export const APPEARANCE_THEMES = [
  { id: 'default', label: 'Default', className: undefined },
  { id: 'ocean', label: 'Ocean', className: 'shell-theme-ocean' },
] as const satisfies readonly AppearanceOption<AppearanceTheme>[];

// Voyager applies the explicit `shell-style-voyager` class — the point of
// emitting voyager.css. The class is a no-op explicit baseline (proven by
// the strip-then-apply test in examples/ide-demo/e2e/styles.spec.ts).
// Wiring it to `className: undefined` would leave the public contract
// untested in the canonical demo.
export const APPEARANCE_STYLES = [
  { id: 'voyager', label: 'Voyager', className: 'shell-style-voyager' },
  { id: 'nautilus', label: 'Nautilus', className: 'shell-style-nautilus' },
  { id: 'meadow', label: 'Meadow', className: 'shell-style-meadow' },
  { id: 'observatory', label: 'Observatory', className: 'shell-style-observatory' },
  { id: 'lantern', label: 'Lantern', className: 'shell-style-lantern' },
] as const satisfies readonly AppearanceOption<AppearanceStyle>[];

export const APPEARANCE_MODES = [
  { id: 'dark', label: 'Dark', className: undefined },
  { id: 'light', label: 'Light', className: 'shell-light' },
] as const satisfies readonly AppearanceOption<AppearanceMode>[];

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'default',
  style: 'voyager',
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
