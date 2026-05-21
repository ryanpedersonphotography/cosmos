import type { DockSurfaceProps } from 'shell-system';
import { WelcomeTool } from './tools/WelcomeTool';
import { NotesTool } from './tools/NotesTool';

// Lesson 3 — tool registration. The registry is a plain object — no
// factory required. Add new tools by importing the component and adding
// a key here. `satisfies` shape-checks the assignment against
// <DockSurface tools={…}> without widening the inferred type, so each
// tool's params signature stays narrow at the call site.
//
// Lesson 7 — where to add new tools. Add a new file under src/tools/,
// then add a key to this object. That's the entire registration path.
export const catalog = {
  welcome: WelcomeTool,
  notes: NotesTool,
} satisfies DockSurfaceProps['tools'];
