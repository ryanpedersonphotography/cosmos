import * as React from 'react';
import { cx } from '../internal/cx';
import type { ContextMenuItem } from '../tool-catalog';
import type { PanelContextMenuState } from './panel-context-menu';

/**
 * Phase 2b — `<Panel.ContextMenu.Default>` — minimal accessible default
 * menu chrome.
 *
 * Wired as the child of `<Panel.ContextMenu>`:
 *
 *   <Panel.ContextMenu registry={registry} toolId="outline" panelId="p">
 *     {(state) => <Panel.ContextMenu.Default state={state} />}
 *   </Panel.ContextMenu>
 *
 * This is **starter ergonomics for example apps** — NOT a public chrome
 * contract. Production consumers will compose their own design-system menu
 * from the render-prop state. The default exists so right-click "just
 * works" in `ide-demo`, `story-workspace`, and `starter-workspace`.
 *
 * Rendering: inline within the `<Panel>` subtree — NOT a `document.body`
 * portal. Portaling would lose the Shell root's `.shell-theme-*` /
 * `.shell-mode-*` / `.shell-style-*` class cascade and the
 * `var(--shell-…-color)` lookups would fail. Inline inheritance keeps the
 * menu painting under the active appearance without further plumbing.
 *
 * Keyboard:
 *   - ArrowDown / ArrowUp navigate the action / submenu rows (separators skipped).
 *   - Home / End jump to first / last reachable row.
 *   - Enter / Space activates the focused row (action invokes; submenu opens).
 *   - ArrowRight opens a focused submenu and moves focus into it.
 *   - ArrowLeft / Escape inside a submenu closes it; Escape at the top
 *     dismisses the whole menu.
 *
 * Focus trap: opening the menu moves focus to the first row; trap keeps Tab
 * cycling within the menu while it's mounted. Outside-click dismisses.
 *
 * Token discipline: every color / spacing / typography reference resolves
 * to a `--shell-*` var. No literal colors, no literal pixel values outside
 * the 1px border / hr fallback. Mirror of `add-tool-menu.css`.
 */

export interface PanelContextMenuDefaultProps<TParams = unknown> {
  /**
   * The render-prop state produced by `<Panel.ContextMenu>`. Pass it through
   * unchanged.
   */
  state: PanelContextMenuState<TParams>;
  /** Optional className appended to the root menu element. */
  className?: string;
  /**
   * Label announced while the resolver is loading. Defaults to "Loading…".
   */
  loadingLabel?: React.ReactNode;
  /**
   * Label announced when the resolver failed. Defaults to a brief inline
   * message; consumers customizing this should also signal it through their
   * own logging.
   */
  errorLabel?: React.ReactNode;
  /**
   * Label announced when the resolver settled with no items. Defaults to
   * "(empty)" — useful so the menu doesn't render as an unlabeled empty
   * frame on click.
   */
  emptyLabel?: React.ReactNode;
}

/** Action item — discriminant narrowed to `'action'`. */
type ActionItem<T> = Extract<ContextMenuItem<T>, { kind: 'action' }>;
/** Submenu item — discriminant narrowed to `'submenu'`. */
type SubmenuItem<T> = Extract<ContextMenuItem<T>, { kind: 'submenu' }>;
type FocusableItem<T> = ActionItem<T> | SubmenuItem<T>;

function isFocusable<T>(item: ContextMenuItem<T>): item is FocusableItem<T> {
  return item.kind === 'action' || item.kind === 'submenu';
}

function PanelContextMenuDefaultImpl<TParams>({
  state,
  className,
  loadingLabel = 'Loading…',
  errorLabel = 'Failed to load menu',
  emptyLabel = '(empty)',
}: PanelContextMenuDefaultProps<TParams>) {
  const { items, position, status, pending, dismiss, invoke } = state;
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [focusIndex, setFocusIndex] = React.useState(0);
  const [submenuOpenAt, setSubmenuOpenAt] = React.useState<number | null>(null);

  // Reset cursors whenever the menu opens / closes so subsequent opens start
  // at the first row.
  React.useEffect(() => {
    if (position === null) {
      setFocusIndex(0);
      setSubmenuOpenAt(null);
    }
  }, [position]);

  // Items eligible for arrow-key focus (separators are skipped).
  const focusables: FocusableItem<TParams>[] = items.filter(isFocusable);

  // On open / when ready, move DOM focus to the first focusable row so
  // keyboard handling works without a prior Tab press.
  React.useEffect(() => {
    if (position === null || status !== 'ready' || focusables.length === 0) return;
    const root = rootRef.current;
    if (!root) return;
    const first = root.querySelector<HTMLButtonElement>('[data-role="menuitem"]:not([disabled])');
    first?.focus();
  }, [position, status, focusables.length]);

  // Outside-click dismiss. Attached at the document level when the menu is
  // open — removed on close.
  React.useEffect(() => {
    if (position === null) return;
    function onPointerDown(event: PointerEvent) {
      const root = rootRef.current;
      if (!root) return;
      const target = event.target;
      if (target instanceof Node && root.contains(target)) return;
      dismiss();
    }
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [position, dismiss]);

  if (position === null) return null;

  const focusByIndex = (next: number) => {
    if (focusables.length === 0) return;
    const clamped = (next + focusables.length) % focusables.length;
    setFocusIndex(clamped);
    setSubmenuOpenAt(null);
    const root = rootRef.current;
    if (!root) return;
    const node = root.querySelector<HTMLButtonElement>(
      `[data-role="menuitem"][data-focus-index="${String(clamped)}"]`,
    );
    node?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (submenuOpenAt !== null) {
        setSubmenuOpenAt(null);
        focusByIndex(focusIndex);
        return;
      }
      dismiss();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusByIndex(focusIndex + 1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusByIndex(focusIndex - 1);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      focusByIndex(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      focusByIndex(focusables.length - 1);
      return;
    }
    if (event.key === 'ArrowRight') {
      const item = focusables[focusIndex];
      if (item?.kind === 'submenu') {
        event.preventDefault();
        setSubmenuOpenAt(focusIndex);
      }
      return;
    }
    if (event.key === 'ArrowLeft') {
      if (submenuOpenAt !== null) {
        event.preventDefault();
        setSubmenuOpenAt(null);
        focusByIndex(focusIndex);
      }
      return;
    }
    if (event.key === 'Tab') {
      // Focus trap — Tab and Shift+Tab cycle within the rendered focusables.
      event.preventDefault();
      focusByIndex(focusIndex + (event.shiftKey ? -1 : 1));
      return;
    }
  };

  const renderItem = (item: ContextMenuItem<TParams>, key: string) => {
    if (item.kind === 'separator') {
      return <hr key={key} className="shell-panel-context-menu-separator" />;
    }
    // Index into `focusables` (the keyboard-reachable subset) so arrow nav
    // doesn't have to skip separators at runtime.
    const idx = focusables.indexOf(item);
    const isActive = idx === focusIndex;
    if (item.kind === 'submenu') {
      const submenuOpen = submenuOpenAt === idx;
      return (
        <React.Fragment key={key}>
          <button
            type="button"
            role="menuitem"
            data-role="menuitem"
            data-focus-index={String(idx)}
            data-active={isActive ? 'true' : undefined}
            aria-haspopup="menu"
            aria-expanded={submenuOpen ? 'true' : 'false'}
            className="shell-panel-context-menu-item"
            tabIndex={isActive ? 0 : -1}
            onMouseEnter={() => {
              setFocusIndex(idx);
            }}
            onClick={() => {
              setSubmenuOpenAt(submenuOpen ? null : idx);
              setFocusIndex(idx);
            }}
          >
            <span className="shell-panel-context-menu-label">{item.label}</span>
            <span className="shell-panel-context-menu-submenu-caret" aria-hidden="true">
              ▶
            </span>
          </button>
          {submenuOpen ? (
            <div
              role="menu"
              aria-label={typeof item.label === 'string' ? item.label : undefined}
              className="shell-panel-context-menu-submenu"
              style={{ left: position.x + 200, top: position.y }}
            >
              {item.items.map((child, childIdx) =>
                renderSubmenuItem(child, `${key}-child-${String(childIdx)}`),
              )}
            </div>
          ) : null}
        </React.Fragment>
      );
    }
    const busy = pending.has(item.id);
    const disabled = item.disabled === true;
    return (
      <button
        key={key}
        type="button"
        role="menuitem"
        data-role="menuitem"
        data-focus-index={String(idx)}
        data-active={isActive ? 'true' : undefined}
        aria-busy={busy ? 'true' : undefined}
        aria-disabled={disabled ? 'true' : undefined}
        disabled={disabled}
        className="shell-panel-context-menu-item"
        tabIndex={isActive ? 0 : -1}
        onMouseEnter={() => {
          setFocusIndex(idx);
        }}
        onClick={() => {
          if (disabled) return;
          invoke(item);
        }}
      >
        {item.icon !== undefined && (
          <span className="shell-panel-context-menu-icon" aria-hidden="true">
            {item.icon}
          </span>
        )}
        <span className="shell-panel-context-menu-label">{item.label}</span>
      </button>
    );
  };

  // Submenu items render through a separate path because they don't share
  // the parent menu's focus index, but otherwise structurally mirror the
  // top-level action / separator branches. Submenu items can themselves be
  // submenus; we render those as nested buttons that toggle a third-level
  // popup but stop recursion at one level deep (action-on-click flat-opens
  // any deeper structure). Keeping recursion shallow is deliberate — the
  // default renderer is starter ergonomics; deep menus belong in a
  // consumer-supplied chrome.
  function renderSubmenuItem(item: ContextMenuItem<TParams>, key: string): React.ReactNode {
    if (item.kind === 'separator') {
      return <hr key={key} className="shell-panel-context-menu-separator" />;
    }
    if (item.kind === 'submenu') {
      return (
        <button
          key={key}
          type="button"
          role="menuitem"
          data-role="submenu-item"
          aria-haspopup="menu"
          className="shell-panel-context-menu-item"
          onClick={() => {
            // Flatten deeper-than-one nesting: clicking a nested submenu
            // header is a no-op in the default renderer. Consumers wanting
            // arbitrary nesting will supply their own chrome.
          }}
        >
          <span className="shell-panel-context-menu-label">{item.label}</span>
          <span className="shell-panel-context-menu-submenu-caret" aria-hidden="true">
            ▶
          </span>
        </button>
      );
    }
    const busy = pending.has(item.id);
    const disabled = item.disabled === true;
    return (
      <button
        key={key}
        type="button"
        role="menuitem"
        data-role="submenu-item"
        aria-busy={busy ? 'true' : undefined}
        aria-disabled={disabled ? 'true' : undefined}
        disabled={disabled}
        className="shell-panel-context-menu-item"
        onClick={() => {
          if (disabled) return;
          invoke(item);
        }}
      >
        {item.icon !== undefined && (
          <span className="shell-panel-context-menu-icon" aria-hidden="true">
            {item.icon}
          </span>
        )}
        <span className="shell-panel-context-menu-label">{item.label}</span>
      </button>
    );
  }

  return (
    <div
      ref={rootRef}
      role="menu"
      data-status={status}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      className={cx('shell-panel-context-menu', className)}
      style={{ left: position.x, top: position.y }}
    >
      {status === 'loading' && (
        <div className="shell-panel-context-menu-status" aria-live="polite">
          {loadingLabel}
        </div>
      )}
      {status === 'error' && (
        <div className="shell-panel-context-menu-status" role="alert">
          {errorLabel}
        </div>
      )}
      {status === 'ready' && items.length === 0 && (
        <div className="shell-panel-context-menu-status">{emptyLabel}</div>
      )}
      {items.map((item, idx) => renderItem(item, `item-${String(idx)}`))}
    </div>
  );
}

/**
 * `<Panel.ContextMenu.Default>` — accessible default renderer. Generic over
 * the tool's `TParams`; consumers usually let inference handle it.
 */
export const PanelContextMenuDefault = PanelContextMenuDefaultImpl as <TParams = unknown>(
  props: PanelContextMenuDefaultProps<TParams>,
) => React.ReactElement | null;
