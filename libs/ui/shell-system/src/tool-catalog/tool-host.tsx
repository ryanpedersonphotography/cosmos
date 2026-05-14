import type * as React from 'react';
import type { ToolRegistry } from './types';

export interface ToolHostProps<TParams = unknown> {
  /** Registry produced by `createToolRegistry`. */
  registry: ToolRegistry;
  /** Tool to render. Must exist in `registry`. */
  toolId: string;
  /**
   * Optional preset configuration to apply. Resolves to
   * `configuration.params` at render time. `params` (if also provided)
   * overrides this.
   */
  configId?: string;
  /** Explicit params — wins over `configId`. */
  params?: TParams;
  /** Rendered when `toolId` (or `configId`) is unknown. */
  fallback?: React.ReactNode;
}

/**
 * `<ToolHost>` — resolves a `(toolId, configId)` pair against the registry
 * and renders the matching tool component. Pairs with `<Panel.Body>`,
 * `<SplitSurface.Pane>`, or any container — the registry is the only
 * source-of-truth for what's resolvable.
 *
 * In dev, an unknown toolId or configId emits a single `console.warn` and
 * renders `fallback` (or nothing). In production it silently renders the
 * fallback.
 *
 * @example
 *   <Panel.Body>
 *     <ToolHost registry={registry} toolId="node-map" configId="force" />
 *   </Panel.Body>
 */
export function ToolHost<TParams = unknown>({
  registry,
  toolId,
  configId,
  params,
  fallback = null,
}: ToolHostProps<TParams>): React.ReactNode {
  const descriptor = registry.getDescriptor(toolId);

  if (!descriptor) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[shell-system] ToolHost: unknown toolId '${toolId}'. Available: ${
          registry
            .listTools()
            .map((t) => t.id)
            .join(', ') || '(none)'
        }.`,
      );
    }
    return fallback ?? null;
  }

  let resolved: unknown = params;
  if (resolved === undefined && configId !== undefined) {
    const config = registry.getConfiguration(toolId, configId);
    if (!config) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          `[shell-system] ToolHost: tool '${toolId}' has no configuration '${configId}'.`,
        );
      }
      return fallback ?? null;
    }
    resolved = config.params;
  }

  const Component = descriptor.Component as React.FunctionComponent<{
    params?: unknown;
  }>;
  return <Component params={resolved} />;
}
