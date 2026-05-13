import type { DockTool, DockPanelSpec } from '../dock-surface';
import type {
  ToolCatalog,
  ToolConfiguration,
  ToolDescriptor,
  ToolRegistry,
} from './types';

/**
 * `createToolRegistry` — flattens a `ToolCatalog` into the lookup helpers
 * `<DockSurface>`, `<ToolHost>`, and `<AddToolMenu>` consume.
 *
 * @example
 *   const registry = createToolRegistry({
 *     tools: [
 *       {
 *         id: 'node-map',
 *         label: 'Node Map Editor',
 *         Component: NodeMapEditor,
 *         configurations: [
 *           { id: 'hierarchical', label: 'Hierarchical', params: { layout: 'tree' } },
 *           { id: 'force',        label: 'Force-directed', params: { layout: 'force' } },
 *         ],
 *       },
 *     ],
 *   });
 *
 *   <DockSurface tools={registry.tools} initialLayout={[
 *     registry.makePanelSpec({ id: 'n1', toolId: 'node-map', configId: 'force' }),
 *   ]} />
 */
export function createToolRegistry(catalog: ToolCatalog): ToolRegistry {
  const byId = new Map<string, ToolDescriptor<unknown>>();
  const tools: Record<string, DockTool<unknown>> = {};

  for (const tool of catalog.tools) {
    if (process.env.NODE_ENV !== 'production' && byId.has(tool.id)) {
      console.warn(
        `[shell-system] createToolRegistry: duplicate tool id '${tool.id}' — the later entry overwrites the earlier one.`,
      );
    }
    byId.set(tool.id, tool as ToolDescriptor<unknown>);
    tools[tool.id] = tool.Component as DockTool<unknown>;
  }

  const toolsList = catalog.tools as ToolDescriptor<unknown>[];

  const getDescriptor: ToolRegistry['getDescriptor'] = (toolId) =>
    byId.get(toolId);

  const getConfiguration: ToolRegistry['getConfiguration'] = (
    toolId,
    configId,
  ) =>
    byId
      .get(toolId)
      ?.configurations?.find(
        (c): c is ToolConfiguration<unknown> => c.id === configId,
      );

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
    if (
      process.env.NODE_ENV !== 'production' &&
      configId !== undefined &&
      !config &&
      descriptor
    ) {
      console.warn(
        `[shell-system] makePanelSpec: tool '${toolId}' has no configuration '${configId}'. Available: ${(descriptor.configurations ?? []).map((c) => c.id).join(', ') || '(none)'}.`,
      );
    }
    const resolvedTitle = title ?? config?.label;
    const resolvedParams = params ?? config?.params;
    const spec: DockPanelSpec<unknown> = {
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
