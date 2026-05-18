import type * as React from 'react';

import { HarnessCompositionRoute } from './routes/harness-composition';
import { DockReplaceRoute } from './routes/dock-replace';
import { IconsRoute } from './routes/icons';
import { ContextMenuDefaultRoute } from './routes/context-menu-default';
import { StylesRoute } from './routes/styles';
import { ToolCatalogRoute } from './routes/tool-catalog';
import { ContextMenuAsyncRoute } from './routes/context-menu-async';
import { StoryPersistenceRoute } from './routes/story-persistence';
import { EmptyPanelRoute } from './routes/empty-panel';
import { WorkspaceShapesRoute } from './routes/workspace-shapes';
import { DisclosureHookRoute } from './routes/disclosure-hook';
import { RevealMountPolicyRoute } from './routes/reveal-mount-policy';
import { RegionToggleRoute } from './routes/region-toggle';
import { ActiveViewRoute } from './routes/active-view';
import { ToastRoute } from './routes/toast';
import { DialogRoute } from './routes/dialog';
import { TooltipRoute } from './routes/tooltip';
import { TooltipKeybindingRoute } from './routes/tooltip-keybinding';

/**
 * File-system-style in-app routing. A plain map from `location.pathname` to
 * a route component — no router dependency, no UI library. Each route mounts
 * the minimum library surface needed to host its e2e spec; the default `/`
 * route hosts the composition smoke (six regions + ≥ 4 separators).
 */
const routes: Record<string, React.ComponentType> = {
  '/': HarnessCompositionRoute,
  '/dock-replace': DockReplaceRoute,
  '/icons': IconsRoute,
  '/context-menu-default': ContextMenuDefaultRoute,
  '/styles': StylesRoute,
  '/tool-catalog': ToolCatalogRoute,
  '/context-menu-async': ContextMenuAsyncRoute,
  '/story-persistence': StoryPersistenceRoute,
  '/empty-panel': EmptyPanelRoute,
  '/workspace-shapes': WorkspaceShapesRoute,
  '/disclosure-hook': DisclosureHookRoute,
  '/reveal-mount-policy': RevealMountPolicyRoute,
  '/region-toggle': RegionToggleRoute,
  '/active-view': ActiveViewRoute,
  '/toast': ToastRoute,
  '/dialog': DialogRoute,
  '/tooltip': TooltipRoute,
  '/tooltip-keybinding': TooltipKeybindingRoute,
};

export function App() {
  const Route = routes[window.location.pathname] ?? HarnessCompositionRoute;
  return <Route />;
}
