import type { DockPanelSpec, DockTool } from '../dock-surface';
import type { ToolConfiguration, ToolDescriptor, ToolRegistry } from './types';

/**
 * `buildRegistry` — the canonical accessor surface over a populated
 * `Map<toolId, ToolDescriptor>`. Both `createToolRegistry` and
 * `composeRegistries` differ only in how they populate the Map; this
 * helper is where the seven accessors (`tools`, `getDescriptor`,
 * `getConfiguration`, `resolveParams`, `makePanelSpec`, `listTools`,
 * `listConfigurations`) live. Internal — not exported from the package.
 *
 * The flat `tools` record and `listTools()` array are derived once from
 * `Array.from(byId.values())`. Map insertion order encodes
 * "first-appearance position with later-set content winning," so the
 * iteration order matches the populating loop's first-sighting-of-each-id
 * order even after duplicate-id merges via `mergeDescriptor`.
 */
export function buildRegistry(byId: Map<string, ToolDescriptor>): ToolRegistry {
  const toolsList: ToolDescriptor[] = Array.from(byId.values());
  const tools: Record<string, DockTool<unknown>> = Object.fromEntries(
    toolsList.map((d) => [d.id, d.Component]),
  );

  const getDescriptor: ToolRegistry['getDescriptor'] = (toolId) => byId.get(toolId);

  const getConfiguration: ToolRegistry['getConfiguration'] = (toolId, configId) =>
    byId.get(toolId)?.configurations?.find((c): c is ToolConfiguration => c.id === configId);

  const resolveParams: ToolRegistry['resolveParams'] = (toolId, configId) =>
    getConfiguration(toolId, configId)?.params;

  const makePanelSpec: ToolRegistry['makePanelSpec'] = ({
    id,
    toolId,
    configId,
    title,
    params,
    position,
  }) => {
    const descriptor = byId.get(toolId);
    if (process.env.NODE_ENV !== 'production' && !descriptor) {
      console.warn(
        `[shell-system] makePanelSpec: unknown toolId '${toolId}'. Registered: ${Array.from(byId.keys()).join(', ') || '(none)'}.`,
      );
    }
    const config = configId
      ? descriptor?.configurations?.find((c) => c.id === configId)
      : undefined;
    if (process.env.NODE_ENV !== 'production' && configId !== undefined && !config && descriptor) {
      console.warn(
        `[shell-system] makePanelSpec: tool '${toolId}' has no configuration '${configId}'. Available: ${(descriptor.configurations ?? []).map((c) => c.id).join(', ') || '(none)'}.`,
      );
    }
    const resolvedTitle = title ?? config?.label;
    const resolvedParams = params ?? config?.params;
    const spec: DockPanelSpec = {
      id,
      toolId,
      ...(resolvedTitle !== undefined ? { title: resolvedTitle } : {}),
      ...(resolvedParams !== undefined ? { params: resolvedParams } : {}),
      ...(position ? { position } : {}),
    };
    return spec;
  };

  const listTools: ToolRegistry['listTools'] = () => toolsList;

  const listConfigurations: ToolRegistry['listConfigurations'] = (toolId) =>
    byId.get(toolId)?.configurations ?? [];

  return {
    tools,
    getDescriptor,
    getConfiguration,
    resolveParams,
    makePanelSpec,
    listTools,
    listConfigurations,
  };
}
