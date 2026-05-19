import { Toolbar } from 'shell-system';

export type ThemeName = 'default' | 'ocean';
export type ModeName = 'dark' | 'light';
export type StyleName = 'voyager' | 'nautilus' | 'meadow' | 'observatory' | 'lantern';

export const THEMES: readonly ThemeName[] = ['default', 'ocean'];
export const MODES: readonly ModeName[] = ['dark', 'light'];
export const STYLES: readonly StyleName[] = [
  'voyager',
  'nautilus',
  'meadow',
  'observatory',
  'lantern',
];

export function appearanceClassName(theme: ThemeName, mode: ModeName, style: StyleName): string {
  return `shell-theme-${theme} shell-mode-${mode} shell-style-${style}`;
}

interface AppearanceSwitcherProps {
  theme: ThemeName;
  mode: ModeName;
  style: StyleName;
  onThemeChange: (theme: ThemeName) => void;
  onModeChange: (mode: ModeName) => void;
  onStyleChange: (style: StyleName) => void;
}

/**
 * Three button groups in the toolbar — theme × mode × style. The
 * visible cascade across colors / spacing / borders when these click
 * is the token system at work; no JS-driven style changes, just three
 * independent CSS classes on the Shell root.
 */
export function AppearanceSwitcher({
  theme,
  mode,
  style,
  onThemeChange,
  onModeChange,
  onStyleChange,
}: AppearanceSwitcherProps) {
  return (
    <>
      {THEMES.map((t) => (
        <Toolbar.Item
          key={t}
          active={theme === t}
          aria-label={`Set theme ${t}`}
          onClick={() => {
            onThemeChange(t);
          }}
        >
          {t}
        </Toolbar.Item>
      ))}
      <Toolbar.Divider />
      {MODES.map((m) => (
        <Toolbar.Item
          key={m}
          active={mode === m}
          aria-label={`Set mode ${m}`}
          onClick={() => {
            onModeChange(m);
          }}
        >
          {m}
        </Toolbar.Item>
      ))}
      <Toolbar.Divider />
      {STYLES.map((s) => (
        <Toolbar.Item
          key={s}
          active={style === s}
          aria-label={`Set style ${s}`}
          onClick={() => {
            onStyleChange(s);
          }}
        >
          {s}
        </Toolbar.Item>
      ))}
    </>
  );
}
