import type { DockPanelSpec } from '../dock-surface';
import type { ToolPick } from './add-tool-menu';
import type { ToolConfiguration, ToolRegistry } from './types';

export interface MakePanelSpecFromToolPickInput {
  registry: ToolRegistry;
  pick: ToolPick;
  /** Unique panel id for the new DockSurface panel. */
  id: string;
  /** Saved configurations keyed by toolId, usually from `useSavedToolConfigurations()`. */
  savedConfigurations?: Record<string, ToolConfiguration[]>;
  /** Overrides the resolved configuration title. */
  title?: string;
  /** Overrides the resolved configuration params. */
  params?: unknown;
  position?: DockPanelSpec['position'];
}

/**
 * Convert an `AddToolMenu` pick into a complete `DockPanelSpec`.
 *
 * `ToolRegistry.makePanelSpec()` only knows about built-in catalog
 * configurations. This helper resolves saved configurations too, so a picked
 * saved preset carries its params into the panel instead of becoming an
 * unknown `configId`.
 */
export function makePanelSpecFromToolPick({
  registry,
  pick,
  id,
  savedConfigurations,
  title,
  params,
  position,
}: MakePanelSpecFromToolPickInput): DockPanelSpec {
  const saved = findSavedConfiguration(savedConfigurations, pick.toolId, pick.configId);
  const builtin = pick.configId ? registry.getConfiguration(pick.toolId, pick.configId) : undefined;
  const resolved = pick.configSource === 'saved' ? saved : (builtin ?? saved);

  if (process.env.NODE_ENV !== 'production' && pick.configSource === 'saved' && !saved) {
    console.warn(
      `[shell-system] makePanelSpecFromToolPick: saved configuration '${pick.configId ?? '(none)'}' was not found for tool '${pick.toolId}'.`,
    );
  }

  if (resolved) {
    return registry.makePanelSpec({
      id,
      toolId: pick.toolId,
      title: title ?? resolved.label,
      params: params ?? resolved.params,
      position,
    });
  }

  return registry.makePanelSpec({
    id,
    toolId: pick.toolId,
    ...(pick.configId !== undefined ? { configId: pick.configId } : {}),
    ...(title !== undefined ? { title } : {}),
    ...(params !== undefined ? { params } : {}),
    ...(position ? { position } : {}),
  });
}

function findSavedConfiguration(
  savedConfigurations: Record<string, ToolConfiguration[]> | undefined,
  toolId: string,
  configId: string | undefined,
): ToolConfiguration | undefined {
  if (!configId) return undefined;
  return savedConfigurations?.[toolId]?.find((configuration) => configuration.id === configId);
}
