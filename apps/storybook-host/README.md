# storybook-host

Central Storybook instance for the Cosmos monorepo. Pulls stories from all UI and tool libraries into a single workshop with theme/style switching.

## Commands

```sh
pnpm nx storybook storybook-host        # Dev server (hot-reload)
pnpm nx build-storybook storybook-host   # Static build → storybook-static/
```

## Adding stories for a new library

1. **Write a story** in the library: `libs/<type>/<name>/src/lib/<name>.stories.tsx`

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MyComponent } from './my-component';

const meta: Meta<typeof MyComponent> = {
  title: 'tool/MyComponent',  // prefix with ui/ or tool/ to group by type
  component: MyComponent,
};
export default meta;

type Story = StoryObj<typeof MyComponent>;

export const Default: Story = {};
```

2. **Register the glob** in `.storybook/main.ts`:

```ts
stories: [
  // ... existing entries
  '../../../libs/<type>/<name>/src/**/*.@(mdx|stories.@(js|jsx|ts|tsx))',
],
```

3. **Add implicit dependency** in `project.json` if the lib isn't already imported transitively:

```json
"implicitDependencies": ["shell-system", "tree-view", "<name>"]
```

## Theme decorator

The `preview.ts` decorator wraps every story in a theme/style switcher. It provides:

- **4 theme+mode combos:** Default Dark, Default Light, Ocean Dark, Ocean Light
- **5 style variants:** Voyager, Nautilus, Meadow, Lantern, Observatory

Buttons appear at the top of each story. The decorator applies the correct `shell-theme-*`, `shell-mode-*`, and `shell-style-*` CSS classes, matching how the production app consumes shell-system tokens.

## CSS imports

`preview.ts` loads two stylesheets that all stories depend on:

```ts
import '../../../libs/ui/shell-system/src/preset.css';
import 'dockview-react/dist/styles/dockview.css';
```

`preset.css` bundles foundation tokens + default theme + default style + all component CSS. Stories that need additional theme/style CSS get it via the decorator's class switching (the theme/style CSS files are loaded by `preset.css`).

## Currently registered libraries

Stories are pulled from these libraries (configured in `.storybook/main.ts`):

| Library | Story glob |
|---------|-----------|
| shell-system | `libs/ui/shell-system/src/**/*.stories.*` |
| tree-view | `libs/ui/tree-view/src/**/*.stories.*` |
| card | `libs/ui/card/src/**/*.stories.*` |
| kanban-board | `libs/ui/kanban-board/src/**/*.stories.*` |
| drop-slot | `libs/ui/drop-slot/src/**/*.stories.*` |
| node-map | `libs/tool/node-map/src/**/*.stories.*` |
| beat-board | `libs/tool/beat-board/src/**/*.stories.*` |
| command-console | `libs/tool/command-console/src/**/*.stories.*` |
| prose-editor | `libs/tool/prose-editor/src/**/*.stories.*` |
