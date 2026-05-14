import type { DockTool, DockPanelSpec } from '../dock-surface';
import type { ToolDescriptor, ToolConfiguration, ToolRegistry } from './types';

/**
 * `composeRegistries` — merge multiple `ToolRegistry`s into a single
 * registry. Use to assemble a catalog from per-system contributions: each
 * subsystem (editor pack, brainstorm pack, db pack, plugin) ships its own
 * registry; the host composes them at app init.
 *
 * Conflict rules:
 *   - Duplicate `toolId`s: the LATER registry wins. A dev-mode warn fires
 *     so accidental collisions are noisy.
 *   - Configurations for the same tool merge by union — later entries
 *     overwrite earlier `configuration.id` collisions, again with a
 *     dev-mode warn.
 *
 * The returned registry is a fresh `ToolRegistry` — the inputs are not
 * mutated. Calling `composeRegistries(r)` with a single registry returns
 * an equivalent (but freshly allocated) registry; the identity is NOT
 * preserved.
 *
 * **WARNING — silent type-shape mismatch under config-id collisions.**
 * When two systems contribute the same `toolId` with a same-`configId`
 * configuration, the LATER configuration wins for the params payload BUT
 * the earlier system's `Component` may still be active (depending on
 * registry order). Since `params` is type-erased at the registry boundary
 * (`Record<string, DockTool<any>>`), TypeScript will NOT catch a mismatch
 * like `{ filename }` vs `{ path }`. The dev warn is the only protection
 * and it's silent in production. To avoid this:
 *   - Namespace `configuration.id` per system (e.g. `editor:main`,
 *     `brainstorm:force`) so collisions become visible.
 *   - Treat duplicate `toolId`s as a design smell — prefer separate ids
 *     for different concepts (a "node-map" with `{ layout }` and a
 *     "graph-editor" with `{ schema }` are different tools).
 *
 * `composeRegistries` does NOT preserve provenance — there is no
 * `getSource(toolId): ToolRegistry` method on the returned registry. This
 * is intentional: a single composed registry behaves identically to a
 * freshly-created one. For plugin-system UIs that need "this tool is
 * from the brainstorm pack" introspection, build a parallel
 * `Record<string, systemName>` alongside your `composeRegistries` call.
 *
 * @example
 *   const core      = createToolRegistry(coreCatalog);
 *   const brainstorm = createToolRegistry(brainstormCatalog);
 *   const db        = createToolRegistry(dbCatalog);
 *   const app       = composeRegistries(core, brainstorm, db);
 *
 *   <DockSurface tools={app.tools} initialLayout={[
 *     app.makePanelSpec({ id: 'p1', toolId: 'node-map', configId: 'force' }),
 *     app.makePanelSpec({ id: 'p2', toolId: 'db-explorer', configId: 'sql' }),
 *   ]} />
 */
export function composeRegistries(...registries: ToolRegistry[]): ToolRegistry {
  // Re-build through ToolDescriptor objects so the merged registry behaves
  // exactly like a freshly-created one. This avoids subtle differences
  // between `tools` and `getDescriptor` lookup paths.
  const merged = new Map<string, ToolDescriptor>();
  const orderedIds: string[] = [];

  for (const registry of registries) {
    for (const descriptor of registry.listTools()) {
      if (merged.has(descriptor.id)) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn(
            `[shell-system] composeRegistries: duplicate toolId '${descriptor.id}' — the later registry overrides.`,
          );
        }
        // Justified non-null: the surrounding `if (merged.has(descriptor.id))`
        // guard guarantees the entry exists at this point.
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const existing = merged.get(descriptor.id)!;
        // Merge configurations: later configuration with same id wins.
        const configById = new Map<string, ToolConfiguration>();
        for (const c of existing.configurations ?? []) configById.set(c.id, c);
        for (const c of descriptor.configurations ?? []) {
          if (configById.has(c.id) && process.env.NODE_ENV !== 'production') {
            console.warn(
              `[shell-system] composeRegistries: duplicate configuration '${c.id}' on tool '${descriptor.id}' — later wins.`,
            );
          }
          configById.set(c.id, c);
        }
        merged.set(descriptor.id, {
          ...descriptor,
          configurations: Array.from(configById.values()),
        });
        // Keep its original position in orderedIds.
      } else {
        merged.set(descriptor.id, descriptor);
        orderedIds.push(descriptor.id);
      }
    }
  }

  // Justified non-null: every id in `orderedIds` was pushed alongside a
  // `merged.set(id, ...)` call above; the map is guaranteed populated.
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const toolsList = orderedIds.map((id) => merged.get(id)!);
  const tools: Record<string, DockTool<unknown>> = {};
  for (const d of toolsList) tools[d.id] = d.Component;

  const getDescriptor: ToolRegistry['getDescriptor'] = (toolId) => merged.get(toolId);
  const getConfiguration: ToolRegistry['getConfiguration'] = (toolId, configId) =>
    merged.get(toolId)?.configurations?.find((c) => c.id === configId);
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
    const descriptor = merged.get(toolId);
    if (process.env.NODE_ENV !== 'production' && !descriptor) {
      console.warn(`[shell-system] makePanelSpec: unknown toolId '${toolId}'.`);
    }
    const config = configId
      ? descriptor?.configurations?.find((c) => c.id === configId)
      : undefined;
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

  return {
    tools,
    getDescriptor,
    getConfiguration,
    resolveParams,
    makePanelSpec,
    listTools: () => toolsList,
    listConfigurations: (toolId) => merged.get(toolId)?.configurations ?? [],
  };
}

/**
 * `defineTool` — identity helper that lets TypeScript infer `TParams` from
 * the `Component` and `configurations[*].params` slots so consumers
 * author catalogs without re-stating generics.
 *
 * @example
 *   const editorTool = defineTool<{ filename: string }>({
 *     id: 'editor',
 *     label: 'Editor',
 *     Component: Editor,
 *     configurations: [
 *       { id: 'main', label: 'main.tsx', params: { filename: 'main.tsx' } },
 *     ],
 *   });
 */
export function defineTool<TParams = unknown>(
  descriptor: ToolDescriptor<TParams>,
): ToolDescriptor<TParams> {
  return descriptor;
}

/**
 * `defineConfiguration` — same identity pattern for individual
 * configurations. Useful when contributors want to publish presets in
 * isolation, e.g. a shared "presets" package per design system.
 */
export function defineConfiguration<TParams = unknown>(
  configuration: ToolConfiguration<TParams>,
): ToolConfiguration<TParams> {
  return configuration;
}
