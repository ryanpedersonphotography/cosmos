import type { CommandCatalog, CommandRegistry } from './types';

type ErasedDescriptor = CommandRegistry[string];

/**
 * `createCommandRegistry` — flattens a `CommandCatalog` into the lookup
 * record consumers (and the headless `useCommandRegistry` hook) read.
 *
 * Duplicate `command.id` entries within a single catalog are merged with
 * the same policy `createToolRegistry` uses (warn-later-wins): a dev-mode
 * `console.warn` fires per duplicate id and the LATER descriptor wins.
 * See `src/tool-catalog/create-tool-registry.ts:42-59` for the precedent.
 *
 * This factory is the IMPERATIVE entry point — a starting set baked at
 * construction. Runtime contributions from React trees go through
 * `useCommandRegistry().register` / `<CommandContributor>`. The two
 * coexist: a registry can be seeded with built-ins via this factory and
 * still accept contributions at render time.
 *
 * @example
 *   const builtins = createCommandRegistry({
 *     commands: [
 *       { id: 'editor.save', title: 'Save', run: () => save() },
 *     ],
 *   });
 *
 *   <CommandRegistryProvider initialRegistry={builtins}>
 *     <App />
 *   </CommandRegistryProvider>
 */
export function createCommandRegistry(catalog: CommandCatalog): CommandRegistry {
  const byId = new Map<string, ErasedDescriptor>();

  for (const command of catalog.commands) {
    const prev = byId.get(command.id);
    if (process.env.NODE_ENV !== 'production' && prev) {
      console.warn(
        `[shell-system] createCommandRegistry: duplicate command id '${command.id}' — later wins.`,
      );
    }
    byId.set(command.id, command);
  }

  const out: CommandRegistry = Object.create(null) as CommandRegistry;
  for (const [id, descriptor] of byId) {
    out[id] = descriptor;
  }
  return out;
}
