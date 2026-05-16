import { buildRegistry } from './build-registry';
import { mergeDescriptor } from './merge-descriptor';
import type { ToolCatalog, ToolDescriptor, ToolRegistry } from './types';

/**
 * `createToolRegistry` — flattens a `ToolCatalog` into the lookup helpers
 * `<DockSurface>`, `<ToolHost>`, and `<AddToolMenu>` consume.
 *
 * Duplicate `tool.id` entries within a single catalog are merged with the
 * same policy `composeRegistries` uses for cross-registry collisions:
 * top-level fields (label, Component, icon, group, description) come from
 * the LATER entry; `configurations` are unioned by `configuration.id`,
 * with later entries winning on collision. A dev-mode warn fires per
 * duplicate `toolId` and per duplicate `configuration.id` so accidental
 * collisions are noisy. The "silent type-shape mismatch" caveat from
 * `mergeDescriptor` applies — namespace `configuration.id` per system or
 * keep `toolId` unique to avoid it.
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
  const byId = new Map<string, ToolDescriptor>();

  for (const tool of catalog.tools) {
    const prev = byId.get(tool.id);
    if (process.env.NODE_ENV !== 'production' && prev) {
      console.warn(
        `[shell-system] createToolRegistry: duplicate tool id '${tool.id}' — top-level fields from the later entry win; configurations union.`,
      );
    }
    byId.set(
      tool.id,
      prev
        ? mergeDescriptor(prev, tool as ToolDescriptor, (configId) => {
            if (process.env.NODE_ENV !== 'production') {
              console.warn(
                `[shell-system] createToolRegistry: duplicate configuration '${configId}' on tool '${tool.id}' — later wins.`,
              );
            }
          })
        : (tool as ToolDescriptor),
    );
  }

  return buildRegistry(byId);
}
