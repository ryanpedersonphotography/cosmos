import * as React from 'react';

import { PanelAction } from '../panel/panel-action';
import { ChevronDown, ChevronRight } from '../icons';
import { useShell, type ShellRegion } from '../shell';

/**
 * Props for {@link ShellRegionToggle}.
 *
 * @public
 */
export interface ShellRegionToggleProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'aria-label' | 'aria-pressed' | 'onClick' | 'children'
  > {
  /** Which Shell region the toggle controls. */
  region: ShellRegion;
  /**
   * Required accessible label — the rendered element is icon-only.
   * Forwarded as PanelAction's `aria-label`.
   */
  label: string;
  /**
   * Optional icon override. When omitted, a default chevron is rendered based
   * on the current `useShell().collapsed[region]` state — `ChevronRight` when
   * the region is collapsed (suggesting "click to expand toward the center")
   * and `ChevronDown` when the region is visible (suggesting "click to
   * collapse"). Consumers pass a single `icon` to opt out of the
   * state-dependent default.
   */
  icon?: React.ReactNode;
  /**
   * Optional state-dependent icon override. When supplied alongside `icon`,
   * `collapsedIcon` is rendered while the region is collapsed and `icon` is
   * rendered while the region is visible. When only one of the two is
   * supplied, the supplied one is rendered in both states (consumer made an
   * explicit single-icon choice).
   */
  collapsedIcon?: React.ReactNode;
  /**
   * Optional click handler. Runs IN ADDITION to the built-in
   * `useShell().toggle(region)` call — the toggle always fires; the handler
   * is invoked afterwards so consumers can observe / analytics-track the
   * click without re-implementing the toggle wiring.
   */
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

/**
 * Default state-dependent chevron — `ChevronRight` while collapsed,
 * `ChevronDown` while visible. The two icons share the same 16x16 viewBox so
 * the swap is purely a glyph change.
 */
function DefaultChevron({ collapsed }: { collapsed: boolean }): React.ReactElement {
  return collapsed ? <ChevronRight /> : <ChevronDown />;
}

/**
 * `ShellRegionToggle` — declarative wrapper for the common case of "render a
 * panel-header action button that toggles a Shell region." Composes
 * {@link PanelAction} (visual + a11y surface), {@link useShell} (ambient
 * collapsed state + `toggle`), and a default chevron from `src/icons/`.
 *
 * Must be rendered inside a `<Shell>` subtree — internally calls `useShell()`,
 * which throws `useShell / Shell.* must be used inside <Shell>` if no
 * ancestor exists.
 *
 * Forwards every other `ButtonHTMLAttributes` prop (className, style, type,
 * disabled, data-*, etc) to the underlying button via PanelAction's
 * `...props` spread; consumer values win on conflict per the project's
 * consumer-style-wins convention.
 *
 * @example
 * ```tsx
 * import { Panel, ShellRegionToggle } from 'shell-system';
 *
 * <Panel.Header
 *   title="Inspector"
 *   actions={<ShellRegionToggle region="right" label="Toggle inspector" />}
 * />
 * ```
 *
 * @public
 */
export const ShellRegionToggle = React.forwardRef<HTMLButtonElement, ShellRegionToggleProps>(
  function ShellRegionToggle(
    { region, label, icon, collapsedIcon, onClick, ...rest },
    ref,
  ): React.ReactElement {
    const { collapsed, toggle } = useShell();
    const isCollapsed = collapsed[region];
    const pressed = !isCollapsed;

    // Icon selection rules:
    //   - If both `icon` and `collapsedIcon` are supplied → state-dependent pair.
    //   - If only `icon` is supplied → render it in both states (consumer chose a single icon).
    //   - If only `collapsedIcon` is supplied → render it in both states (mirrored).
    //   - If neither → fall back to the default chevron pair.
    let resolvedIcon: React.ReactNode;
    if (icon !== undefined && collapsedIcon !== undefined) {
      resolvedIcon = isCollapsed ? collapsedIcon : icon;
    } else if (icon !== undefined) {
      resolvedIcon = icon;
    } else if (collapsedIcon !== undefined) {
      resolvedIcon = collapsedIcon;
    } else {
      resolvedIcon = <DefaultChevron collapsed={isCollapsed} />;
    }

    const handleClick = React.useCallback<React.MouseEventHandler<HTMLButtonElement>>(
      (event) => {
        toggle(region);
        onClick?.(event);
      },
      [toggle, region, onClick],
    );

    return (
      <PanelAction
        ref={ref}
        aria-label={label}
        aria-pressed={pressed}
        icon={resolvedIcon}
        onClick={handleClick}
        {...rest}
      />
    );
  },
);
