# Style Dictionary Reference (Cosmos Token Pipeline)

> Version: Style Dictionary 4.x | Node.js: 18+
> Cosmos context: Token pipeline for `libs/ui/shell-system/`.
> Source tokens: `libs/ui/shell-system/tokens/`
> Generated output: `libs/ui/shell-system/src/tokens/` (DO NOT hand-edit)

---

## Architecture Overview

```
tokens/                              (source of truth — edit these)
├── foundation.json                  (spacing, typography, radius, z-index, motion)
├── color-aliases.json               (semantic color aliases → --shell-* HSL channels)
└── [theme/style JSON files]

  ↓  Style Dictionary build pipeline  ↓

src/tokens/                          (generated — DO NOT hand-edit)
├── foundation.css                   (global layout tokens)
├── dockview-theme.css               (--dv-* → --shell-* bridge)
├── themes/
│   ├── default-dark.css             (HSL channel variables)
│   ├── default-light.css
│   ├── ocean-dark.css
│   └── ocean-light.css
└── styles/
    ├── voyager.css                  (sizing, spacing, typography scale)
    ├── lantern.css
    ├── meadow.css
    ├── nautilus.css
    └── observatory.css
```

---

## Token JSON Format

### foundation.json

Design Token Community Group (DTCG) format: `{ "value": "...", "type": "..." }`.

```json
{
  "space-0":  { "value": "0",    "type": "dimension" },
  "space-4":  { "value": "4px",  "type": "dimension" },
  "space-8":  { "value": "8px",  "type": "dimension" },
  "space-16": { "value": "16px", "type": "dimension" },
  "space-24": { "value": "24px", "type": "dimension" },

  "radius-pill": { "value": "9999px", "type": "dimension" },

  "font-sans": {
    "value": "ui-sans-serif, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Arial, sans-serif",
    "type": "fontFamily"
  },
  "font-mono": {
    "value": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    "type": "fontFamily"
  },

  "leading-tight": { "value": "1.25", "type": "number" },
  "leading-base":  { "value": "1.4",  "type": "number" },

  "dur-fast": { "value": "0.12s", "type": "duration" },
  "dur-med":  { "value": "0.18s", "type": "duration" },
  "ease":     { "value": "cubic-bezier(0.2, 0.7, 0.3, 1)", "type": "cubicBezier" },

  "z-tab":    { "value": "10",   "type": "number" },
  "z-popup":  { "value": "100",  "type": "number" },
  "z-modal":  { "value": "1000", "type": "number" },

  "toast-width":     { "value": "320px",  "type": "dimension" },
  "dialog-max-width": { "value": "480px", "type": "dimension" },
  "tooltip-offset":  { "value": "8px",    "type": "dimension" }
}
```

Supported types: `dimension`, `color`, `fontFamily`, `number`, `duration`, `cubicBezier`, `shadow`.

### color-aliases.json

Colors reference HSL channel variables set by theme files:

```json
{
  "bg-0-color": { "value": "hsl(var(--shell-bg-0))", "type": "color" },
  "bg-1-color": { "value": "hsl(var(--shell-bg-1))", "type": "color" },
  "fg-color":   { "value": "hsl(var(--shell-fg))",   "type": "color" },
  "fg-muted-color": { "value": "hsl(var(--shell-fg-muted))", "type": "color" },

  "border-color": { "value": "hsl(var(--shell-border))", "type": "color" },

  "accent-color": { "value": "hsl(var(--shell-accent))",          "type": "color" },
  "accent-soft":  { "value": "hsl(var(--shell-accent) / 0.14)",   "type": "color" },
  "accent-line":  { "value": "hsl(var(--shell-accent) / 0.45)",   "type": "color" },

  "tone-default-bg": { "value": "{bg-2-color}", "type": "color" },
  "tone-accent-fg":  { "value": "{accent-color}", "type": "color" },

  "status-info-color": { "value": "hsl(var(--shell-status-info))", "type": "color" },
  "status-warn-color": { "value": "hsl(var(--shell-status-warn))", "type": "color" },
  "status-err-color":  { "value": "hsl(var(--shell-status-err))",  "type": "color" },
  "status-ok-color":   { "value": "hsl(var(--shell-status-ok))",   "type": "color" }
}
```

**Key pattern:** Colors use `hsl(var(--shell-*))` so themes only need to set HSL channels (e.g., `--shell-bg-0: 20 9% 7%`), and alpha variants compose naturally (`hsl(var(--shell-accent) / 0.14)`).

---

## Output Axes: Themes x Styles

The token pipeline generates CSS along two independent axes:

### Themes (color palettes — applied via class)

| Class | Description |
|-------|-------------|
| `.shell-theme-default.shell-mode-dark` | Default dark palette |
| `.shell-theme-default.shell-mode-light` | Default light palette |
| `.shell-theme-ocean.shell-mode-dark` | Ocean dark palette |
| `.shell-theme-ocean.shell-mode-light` | Ocean light palette |

Theme files set HSL channels only:

```css
.shell-theme-default.shell-mode-dark {
  --shell-bg-0: 20 9% 7%;
  --shell-bg-1: 30 13% 9%;
  --shell-fg: 41 24% 87%;
  --shell-accent: 25 71% 58%;
  --shell-status-info: 202 45% 61%;
  /* ... */
}
```

### Styles (sizing/spacing/typography — applied via class)

| Class | Description |
|-------|-------------|
| `.shell-style-voyager` | Balanced default — neutral density |
| `.shell-style-lantern` | Alternative sizing |
| `.shell-style-meadow` | Alternative sizing |
| `.shell-style-nautilus` | Alternative sizing |
| `.shell-style-observatory` | Alternative sizing |

Style files set geometry tokens:

```css
.shell-style-voyager {
  --shell-radius-surface: 0;
  --shell-radius-input: 3px;
  --shell-size-header: 28px;
  --shell-size-tab-height: 26px;
  --shell-text-xs: 10.5px;
  --shell-text-sm: 11.5px;
  --shell-text-md: 12.5px;
  --shell-weight-header: 500;
  --shell-opacity-muted: 0.85;
  /* ... */
}
```

---

## CSS Variable Naming Convention

```
--shell-{category}-{name}
```

| Category | Examples |
|----------|---------|
| `bg-{0-4}` | Background surface layers (0=deepest, 4=elevated) |
| `fg` | Foreground text (fg, fg-muted, fg-dim, fg-faint) |
| `border` | Borders (border, border-strong, border-bright) |
| `accent` | Accent color + variants (accent, accent-soft, accent-line) |
| `status-*` | Status colors (info, warn, err, ok) |
| `space-*` | Spacing scale (0, 1, 2, 4, 6, 8 ... 96) |
| `radius-*` | Border radius (surface, input, chip, pill) |
| `size-*` | Component sizes (header, toolbar, tab-height, icon) |
| `text-*` | Font sizes (xs, sm, md, lg) |
| `weight-*` | Font weights (header, label) |
| `dur-*` | Durations (fast, med) |
| `pad-*` | Padding composites (chip) |
| `z-*` | Z-index layers (tab, handle, popup, modal) |
| `shadow-*` | Box shadows (float) |
| `tab-group-*` | Tab group accent colors |

---

## Dockview Theme Bridge

Maps all `--dv-*` (Dockview CSS variables) to `--shell-*` tokens:

```css
.shell-dockview-theme,
.shell-dockview-theme [class*='dockview-theme-'] {
  --dv-group-view-background-color: var(--shell-bg-1-color);
  --dv-tabs-and-actions-container-background-color: var(--shell-bg-2-color);
  --dv-activegroup-visiblepanel-tab-color: var(--shell-fg-color);
  --dv-drag-over-background-color: var(--shell-accent-soft);
  --dv-floating-box-shadow: var(--shell-shadow-float);
  /* Full mapping: src/tokens/dockview-theme.css */
}
```

The compound selector `[class*='dockview-theme-']` overrides Dockview's built-in `dockview-theme-abyss` class (specificity 0,2,0 beats 0,1,0).

Controlled by `<DockSurface dockviewTokenBridge={true|false} />`.

---

## Build Pipeline

### Regenerate Tokens

```bash
# From workspace root
pnpm tokens
# Or via NX if configured as a target
pnpm nx run shell-system:tokens
```

### Adding a New Token

1. Edit the appropriate JSON file in `libs/ui/shell-system/tokens/`:
   - Layout/geometry → `foundation.json`
   - Semantic colors → `color-aliases.json`
   - Theme HSL channels → theme-specific JSON

2. Follow DTCG format:
   ```json
   "my-new-token": { "value": "16px", "type": "dimension", "comment": "Description" }
   ```

3. Regenerate: `pnpm tokens`

4. Use in CSS: `var(--shell-my-new-token)`

### Adding a New Theme

1. Create `tokens/themes/my-theme-dark.json` and `my-theme-light.json`
2. Define all HSL channel values (`bg-0` through `tab-group-cyan`)
3. Regenerate tokens
4. Apply via class: `.shell-theme-my-theme.shell-mode-dark`

### Adding a New Style

1. Create `tokens/styles/my-style.json`
2. Define all geometry/sizing tokens matching voyager's contract
3. Regenerate tokens
4. Apply via class: `.shell-style-my-style`

---

## Rules

- **NEVER hand-edit files in `src/tokens/`** — they are generated
- **ALWAYS use `--shell-*` prefix** for new CSS variables
- **Theme files set HSL channels only** — not full `hsl()` values
- **Color aliases compose HSL** — `hsl(var(--shell-*))` or `hsl(var(--shell-*) / alpha)`
- **Styles are independent of themes** — any theme x any style combination must work
- **Comments use `"comment"` key** (not `"description"`) in token JSON

---

## Style Dictionary 4.x Key Changes

| Feature | v3 | v4 |
|---------|----|----|
| Module format | CommonJS | ESM (browser-compatible) |
| Config | `config.json` | `config.mjs` / programmatic |
| Token type | CTI hierarchy | `token.type` property (DTCG) |
| Async | Synchronous | Fully async API |
| Node.js | Any | 18+ required |
| Preprocessing | Limited | `preprocessors` hook (before transforms) |
| Expansion | Manual | Auto-expand composite tokens |
