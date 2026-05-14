import * as React from 'react';
import { cx } from '../internal/cx';
import type { ToolConfiguration, ToolRegistry } from './types';

export interface ToolPick {
  toolId: string;
  /** Set when the user picked (or was auto-selected into) a specific configuration. */
  configId?: string;
  /**
   * Source of the picked configuration:
   *   - `'builtin'` — explicitly clicked a built-in entry (only set when
   *     `expandConfigurations` is true and the user clicked a config row)
   *   - `'saved'`   — explicitly clicked a user-saved entry
   *   - `'auto'`    — `expandConfigurations: false` and the menu picked
   *     the FIRST built-in (or saved) configuration silently. Useful for
   *     opening the most-recent-saved-as-default flow.
   */
  configSource?: 'builtin' | 'saved' | 'auto';
}

export interface AddToolMenuProps {
  /** Registry produced by `createToolRegistry`. */
  registry: ToolRegistry;
  /**
   * Saved (runtime-created) configurations to surface alongside the built-in
   * ones, keyed by `toolId`. Typically wired from
   * `useSavedToolConfigurations`.
   */
  savedConfigurations?: Record<string, ToolConfiguration<unknown>[]>;
  /** Fires when the user picks a tool (and optionally a configuration). */
  onPick: (pick: ToolPick) => void;
  /** Optional heading. */
  label?: string;
  /** Extra class names on the root. */
  className?: string;
  /**
   * When `true`, every tool's configurations render inline. When `false`
   * (default), only the tool name shows and clicking a tool with
   * configurations emits a pick with the first configuration; consumers
   * can build their own drilldown UI on top of the registry.
   */
  expandConfigurations?: boolean;
}

interface RenderedGroup {
  groupId: string;
  groupLabel: string;
  toolIds: string[];
}

/**
 * `<AddToolMenu>` — a built-in opinionated picker UI. Renders a flat or
 * grouped list of tools with their built-in and saved configurations, and
 * emits a `ToolPick` when the user clicks an entry.
 *
 * Intentionally minimal: this is a starter UX, not a polished combobox.
 * For richer pickers (search, keyboard nav, virtualized lists), build your
 * own component from `registry.listTools()` and
 * `registry.listConfigurations()` directly — the registry is the source of
 * truth either way.
 *
 * Styled via shell-system tokens (`--shell-bg-*`, `--shell-fg-*`,
 * `--shell-pad-*`) — no inline color literals.
 *
 * @example
 *   const [open, setOpen] = useState(false);
 *   const [picked, setPicked] = useState<DockPanelSpec[]>([]);
 *   return (
 *     <>
 *       <Toolbar.Item onClick={() => setOpen(true)}>+ Add</Toolbar.Item>
 *       {open && (
 *         <AddToolMenu
 *           registry={registry}
 *           expandConfigurations
 *           onPick={({ toolId, configId }) => {
 *             setPicked((prev) => [
 *               ...prev,
 *               registry.makePanelSpec({ id: `${toolId}-${Date.now()}`, toolId, configId }),
 *             ]);
 *             setOpen(false);
 *           }}
 *         />
 *       )}
 *     </>
 *   );
 */
export function AddToolMenu({
  registry,
  savedConfigurations,
  onPick,
  label,
  className,
  expandConfigurations = false,
}: AddToolMenuProps) {
  const allTools = registry.listTools();

  // Group tools by `group` key (falls back to a single 'tools' bucket).
  const groups = React.useMemo<RenderedGroup[]>(() => {
    const seen = new Map<string, RenderedGroup>();
    for (const t of allTools) {
      const groupId = t.group ?? '__default__';
      const groupLabel = t.group ?? 'Tools';
      let entry = seen.get(groupId);
      if (!entry) {
        entry = { groupId, groupLabel, toolIds: [] };
        seen.set(groupId, entry);
      }
      entry.toolIds.push(t.id);
    }
    return Array.from(seen.values());
  }, [allTools]);

  return (
    <div
      role="menu"
      aria-label={label ?? 'Add tool'}
      className={cx('shell-add-tool-menu', className)}
    >
      {label !== undefined && (
        <div className="shell-add-tool-menu-label">{label}</div>
      )}
      {groups.map((group) => (
        <div
          key={group.groupId}
          className="shell-add-tool-menu-group"
          role="group"
          aria-label={group.groupLabel}
        >
          {group.groupId !== '__default__' && (
            <div className="shell-add-tool-menu-group-label">
              {group.groupLabel}
            </div>
          )}
          {group.toolIds.map((toolId) => {
            const tool = registry.getDescriptor(toolId);
            if (!tool) return null;
            const builtin = tool.configurations ?? [];
            const saved = savedConfigurations?.[toolId] ?? [];
            const hasConfigs = builtin.length + saved.length > 0;

            if (!expandConfigurations) {
              return (
                <button
                  key={toolId}
                  type="button"
                  role="menuitem"
                  className="shell-add-tool-menu-item"
                  onClick={() =>
                    onPick({
                      toolId,
                      // Collapsed mode auto-picks the first configuration
                      // (builtin preferred, saved as fallback). The
                      // 'auto' source signals this was NOT an explicit
                      // user pick — consumers can use it to open a
                      // "choose a configuration" sub-flow if desired.
                      ...(builtin[0]
                        ? { configId: builtin[0].id, configSource: 'auto' as const }
                        : saved[0]
                          ? { configId: saved[0].id, configSource: 'auto' as const }
                          : {}),
                    })
                  }
                >
                  {tool.icon !== undefined && (
                    <span className="shell-add-tool-menu-icon" aria-hidden="true">
                      {tool.icon}
                    </span>
                  )}
                  <span className="shell-add-tool-menu-label-text">{tool.label}</span>
                  {hasConfigs && (
                    <span
                      className="shell-add-tool-menu-meta"
                      aria-label={`${builtin.length + saved.length} configurations`}
                    >
                      {builtin.length + saved.length}
                    </span>
                  )}
                </button>
              );
            }

            return (
              <div key={toolId} className="shell-add-tool-menu-tool">
                <div className="shell-add-tool-menu-tool-header">
                  {tool.icon !== undefined && (
                    <span className="shell-add-tool-menu-icon" aria-hidden="true">
                      {tool.icon}
                    </span>
                  )}
                  <span>{tool.label}</span>
                </div>
                {hasConfigs ? (
                  <div className="shell-add-tool-menu-config-list">
                    {builtin.map((c) => (
                      <button
                        key={`builtin:${c.id}`}
                        type="button"
                        role="menuitem"
                        className="shell-add-tool-menu-config"
                        onClick={() =>
                          onPick({
                            toolId,
                            configId: c.id,
                            configSource: 'builtin',
                          })
                        }
                      >
                        <span>{c.label}</span>
                        {c.description !== undefined && (
                          <span className="shell-add-tool-menu-config-desc">
                            {c.description}
                          </span>
                        )}
                      </button>
                    ))}
                    {saved.map((c) => (
                      <button
                        key={`saved:${c.id}`}
                        type="button"
                        role="menuitem"
                        className="shell-add-tool-menu-config"
                        data-source="saved"
                        onClick={() =>
                          onPick({
                            toolId,
                            configId: c.id,
                            configSource: 'saved',
                          })
                        }
                      >
                        <span>{c.label}</span>
                        {c.description !== undefined && (
                          <span className="shell-add-tool-menu-config-desc">
                            {c.description}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    className="shell-add-tool-menu-config"
                    onClick={() => onPick({ toolId })}
                  >
                    Open
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
