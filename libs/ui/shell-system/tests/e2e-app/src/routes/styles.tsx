import * as React from 'react';
import { Shell, Panel, Toolbar } from 'shell-system';

type StyleName = 'voyager' | 'nautilus' | 'meadow' | 'observatory' | 'lantern';
type ThemeName = 'default' | 'ocean';
type ModeName = 'dark' | 'light';

const STYLES: readonly StyleName[] = ['voyager', 'nautilus', 'meadow', 'observatory', 'lantern'];
const THEMES: readonly ThemeName[] = ['default', 'ocean'];
const MODES: readonly ModeName[] = ['dark', 'light'];

// `/styles` — 5 style + 2 theme + 2 mode buttons + a measurable Panel +
// Toolbar surface. Hosts `styles.spec.ts` AND `themes.spec.ts` (Phase 1.2).
export function StylesRoute() {
  const [style, setStyle] = React.useState<StyleName>('voyager');
  const [theme, setTheme] = React.useState<ThemeName>('default');
  const [mode, setMode] = React.useState<ModeName>('dark');
  const className = `shell-theme-${theme} shell-mode-${mode} shell-style-${style}`;
  return (
    <Shell
      className={className}
      defaultSizes={{ top: 32, left: 220, right: 0, bottom: 0, footer: 0 }}
    >
      <Shell.Top>
        <Toolbar>
          {STYLES.map((s) => (
            <Toolbar.Item
              key={s}
              active={style === s}
              onClick={() => {
                setStyle(s);
              }}
            >
              Set style {s}
            </Toolbar.Item>
          ))}
          {THEMES.map((t) => (
            <Toolbar.Item
              key={t}
              active={theme === t}
              onClick={() => {
                setTheme(t);
              }}
            >
              Set theme {t}
            </Toolbar.Item>
          ))}
          {MODES.map((m) => (
            <Toolbar.Item
              key={m}
              active={mode === m}
              onClick={() => {
                setMode(m);
              }}
            >
              Set mode {m}
            </Toolbar.Item>
          ))}
        </Toolbar>
      </Shell.Top>
      <Shell.Left>
        <Panel>
          <Panel.Header title="Measure" />
          <Panel.Body>Measurable panel surface.</Panel.Body>
        </Panel>
      </Shell.Left>
      <Shell.Center>
        <div>styles harness</div>
      </Shell.Center>
    </Shell>
  );
}
