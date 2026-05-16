import type { ToolConfiguration, ToolDescriptor } from './types';

/**
 * `mergeDescriptor` — combine two descriptors that share the same `id`.
 * Top-level fields (label, Component, icon, group, description) come from
 * `next`; `configurations` are unioned by `configuration.id`, with later
 * entries winning on collision.
 *
 * When `prev` and `next` both lack `configurations`, the returned descriptor
 * omits the property entirely — preserves the original shape for callers
 * that switch on `descriptor.configurations !== undefined`. An explicit
 * empty array on either input is preserved as-is.
 *
 * The optional `onConfigCollision` callback fires once per duplicate
 * `configuration.id` found in both sides. Kept as an opt-in callback so this
 * primitive stays pure and free of `process.env` checks; each factory site
 * (`createToolRegistry`, `composeRegistries`) phrases its own dev-warn.
 *
 * **WARNING — silent type-shape mismatch under config-id collisions.**
 * When the two descriptors carry different `Component` references AND
 * different `params` shapes, the merged descriptor uses `next.Component`
 * but may carry `configurations` from `prev` whose `params` were shaped
 * for `prev.Component`. TypeScript will NOT catch a mismatch like
 * `{ filename }` vs `{ path }` because `params` is type-erased at the
 * registry boundary (see ADR-0002). The `onConfigCollision` warn is the
 * only protection at runtime; consumers should treat duplicate `toolId`s
 * as a design smell — namespace `configuration.id` per system
 * (e.g. `editor:main`, `brainstorm:force`) so collisions become visible.
 *
 * Callers are expected to pass descriptors that share the same `id`; the
 * function does not check this.
 */
export function mergeDescriptor(
  prev: ToolDescriptor,
  next: ToolDescriptor,
  onConfigCollision?: (configId: string) => void,
): ToolDescriptor {
  const prevConfigs = prev.configurations;
  const nextConfigs = next.configurations;

  // Fast path: neither side declares configurations — drop the property entirely.
  if (prevConfigs === undefined && nextConfigs === undefined) {
    return { ...next };
  }

  const byConfigId = new Map<string, ToolConfiguration>();
  for (const c of prevConfigs ?? []) byConfigId.set(c.id, c);
  for (const c of nextConfigs ?? []) {
    if (byConfigId.has(c.id)) onConfigCollision?.(c.id);
    byConfigId.set(c.id, c);
  }
  return { ...next, configurations: Array.from(byConfigId.values()) };
}
