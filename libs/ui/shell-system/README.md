# shell-system

Composable React primitives for building IDE-style application shells (think VS Code, Figma, Linear).

Status: scaffolding in progress. Public API will stabilize during the build sequence; this README will be filled out at step 8.

## CSS imports

The package ships three CSS entry points. They are independent so consumers can
override `--shell-*` tokens at `:root` and still pull in primitive styles on
top.

```ts
import 'shell-system/tokens.css';         // Default --shell-* token palette (dark)
import 'shell-system/styles.css';         // Primitive component styles (Panel, Toolbar, Splitter, …)
import 'shell-system/dockview-theme.css'; // Maps --dv-* onto --shell-* — only needed if you use DockSurface
```
