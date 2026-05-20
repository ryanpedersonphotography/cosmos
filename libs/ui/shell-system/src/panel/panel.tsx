import type * as React from 'react';
import { cx } from '../internal/cx';
import { PanelContextMenu, PanelContextMenuRuntimeProvider } from './panel-context-menu';
import { PanelContextMenuDefault } from './panel-context-menu-default';

export type PanelTone = 'default' | 'muted' | 'accent';

export interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Visual tone of the panel chrome (header background + accent). */
  tone?: PanelTone;
}

export interface PanelHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Optional icon shown to the left of the title (typically a 14px svg). */
  icon?: React.ReactNode;
  /** Title text or inline content. Falls through to `children` if omitted. */
  title?: React.ReactNode;
  /** Action slot rendered to the right (typically `<PanelAction />` buttons). */
  actions?: React.ReactNode;
}

export interface PanelBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Remove the body's default padding for tools that own their layout. */
  flush?: boolean;
  /** Disable overflow scrolling on the body. */
  noScroll?: boolean;
}

/**
 * Panel — a region container with an optional header and a scrollable body.
 *
 * Compose with `<Panel.Header />` and `<Panel.Body />`. Use the `tone` prop to
 * shift the header's surface/foreground tokens.
 *
 * @example
 *   <Panel tone="muted">
 *     <Panel.Header icon={<Folder />} title="Files" actions={<PanelAction ... />} />
 *     <Panel.Body flush>
 *       <FileTree />
 *     </Panel.Body>
 *   </Panel>
 */
function PanelRoot({ tone = 'default', className, children, ...props }: PanelProps) {
  // Wrap children in a runtime-items provider so `usePanelContextMenu()` works
  // from anywhere inside the panel (most importantly from tools mounted in
  // `<Panel.Body>`, which are siblings — not descendants — of
  // `<Panel.ContextMenu>`). The provider is a no-op overhead when no
  // `<Panel.ContextMenu>` is mounted; tools without a context menu render
  // unchanged.
  return (
    <div data-tone={tone} className={cx('shell-panel', className)} {...props}>
      <PanelContextMenuRuntimeProvider>{children}</PanelContextMenuRuntimeProvider>
    </div>
  );
}

function PanelHeader({ icon, title, actions, className, children, ...props }: PanelHeaderProps) {
  return (
    <div className={cx('shell-panel-header', className)} {...props}>
      {icon ? <span className="shell-panel-header-icon">{icon}</span> : null}
      <span className="shell-panel-header-title">{title ?? children}</span>
      {actions ? <span className="shell-panel-header-actions">{actions}</span> : null}
    </div>
  );
}

function PanelBody({ flush, noScroll, className, ...props }: PanelBodyProps) {
  return (
    <div
      data-flush={flush ? 'true' : undefined}
      data-noscroll={noScroll ? 'true' : undefined}
      className={cx('shell-panel-body', className)}
      {...props}
    />
  );
}

/**
 * `<Panel.ContextMenu>` — right-click trigger seam. Peer to
 * `<Panel.Header>` / `<Panel.Body>`. Renders nothing chrome-wise; supply
 * the menu UI through a children-as-render-prop. See
 * `./panel-context-menu.tsx` for the contract.
 *
 * `<Panel.ContextMenu.Default>` — the minimal accessible default chrome
 * shipped for example apps (Phase 2b). Wire as the child of
 * `<Panel.ContextMenu>` to get a working right-click menu without
 * supplying any UI. Production consumers will supply their own chrome from
 * the render-prop state.
 */
const PanelContextMenuCompound = Object.assign(PanelContextMenu, {
  Default: PanelContextMenuDefault,
});

export const Panel = Object.assign(PanelRoot, {
  Header: PanelHeader,
  Body: PanelBody,
  ContextMenu: PanelContextMenuCompound,
});
