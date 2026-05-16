import { useId, useState } from 'react';
import './empty-panel.css';

interface EmptyPanelParams {
  /**
   * Dockview panel id this placeholder occupies. Threaded through params so
   * the right-click → "Choose tool…" flow can call `replaceDockPanel(api,
   * panelId, …)` against the correct slot. Set by `makeDockLayout` in
   * App.tsx when the empty-panel is wired into the initial layout.
   */
  panelId?: string;
}

/**
 * Phase 5b — empty-panel placeholder tool.
 *
 * A CONSUMER-defined tool (NOT a shell-system primitive). Demonstrates the
 * Phase 3 `replaceDockPanel` helper end-to-end: this tool renders an
 * inert "Right-click to configure" surface; right-click opens a minimal
 * inline menu with a "Choose tool…" item; clicking it dispatches a
 * `story-workspace:open-chooser` CustomEvent on `window`. App.tsx listens
 * for that event, opens an `<AddToolMenu>` dialog, and on pick calls
 * `replaceDockPanel` to swap the placeholder for the picked tool in the
 * SAME dockview slot — tab position is preserved by Phase 3's helper.
 *
 * Design notes:
 *  - Rendered inside `<DockSurface>` (NOT inside a `<Panel>`) — DockSurface
 *    tools own their own contextmenu wiring; `<Panel.ContextMenu>` doesn't
 *    apply here. The tool component handles `onContextMenu` natively.
 *  - The inline menu is hand-rolled (not `<AddToolMenu>` — that's the
 *    chooser, which opens AFTER the user clicks "Choose tool…"). Two
 *    layers prove the spec's "right-click → 'Choose tool…' → pick X"
 *    user-flow without bypassing the intermediate step.
 *  - All styling consumes shell-system tokens (`var(--shell-fg-muted-color)`,
 *    `var(--shell-bg-2-color)`, `var(--shell-space-*)`, etc.) so the
 *    placeholder visually inherits whichever theme/style/mode the Shell
 *    root has applied. See `empty-panel.css`.
 *  - The inline menu renders inline (no `createPortal`) so the Shell's
 *    `.shell-theme-*` / `.shell-mode-*` / `.shell-style-*` class cascade
 *    resolves the var() lookups — mirrors the Phase 2b friction note.
 */
export function EmptyPanel({ params }: { params?: EmptyPanelParams }) {
  const panelId = params?.panelId ?? '';
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const headingId = useId();

  const dismissMenu = () => {
    setMenu(null);
  };

  const handleContextMenu = (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  };

  const openChooser = () => {
    dismissMenu();
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('story-workspace:open-chooser', {
        detail: { panelId },
      }),
    );
  };

  // Dismiss the inline menu on Escape or outside-click. The handlers attach
  // only while the menu is open — keeps the listener footprint minimal and
  // doesn't fight other panels.
  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismissMenu();
    }
  };

  return (
    <section
      className="story-empty-panel"
      aria-labelledby={headingId}
      onContextMenu={handleContextMenu}
      data-testid="empty-panel"
      data-panel-id={panelId}
    >
      <div className="story-empty-panel-inner">
        <span aria-hidden="true" className="story-empty-panel-glyph">
          ⊕
        </span>
        <h2 id={headingId} className="story-empty-panel-title">
          Empty panel
        </h2>
        <p className="story-empty-panel-hint">Right-click to configure</p>
      </div>

      {menu && (
        <>
          {/* Scrim catches outside clicks so the menu closes when the user
              clicks elsewhere on the empty surface. Rendered inline (no
              portal) so the Shell class cascade reaches it. */}
          <div
            className="story-empty-panel-scrim"
            onClick={dismissMenu}
            onContextMenu={(e) => {
              e.preventDefault();
              dismissMenu();
            }}
            aria-hidden="true"
          />
          <div
            className="story-empty-panel-menu"
            role="menu"
            aria-label="Empty panel actions"
            style={{ top: menu.y, left: menu.x }}
            onKeyDown={handleMenuKeyDown}
            data-testid="empty-panel-menu"
          >
            <button
              type="button"
              role="menuitem"
              className="story-empty-panel-menu-item"
              // biome-ignore lint/a11y/noAutofocus: focus must move to the freshly-opened context-menu item so keyboard users can dismiss with Escape or activate with Enter — matches the Phase 2b default-renderer convention.
              autoFocus
              onClick={openChooser}
            >
              Choose tool…
            </button>
          </div>
        </>
      )}
    </section>
  );
}
