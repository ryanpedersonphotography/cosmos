import * as React from 'react';
import { cx } from '../internal/cx';

export type PanelTone = 'default' | 'muted' | 'accent';

export interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Visual tone of the panel chrome (header background + accent). */
  tone?: PanelTone;
}

export interface PanelHeaderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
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
function PanelRoot({ tone = 'default', className, ...props }: PanelProps) {
  return (
    <div
      data-tone={tone}
      className={cx('shell-panel', className)}
      {...props}
    />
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

export const Panel = Object.assign(PanelRoot, {
  Header: PanelHeader,
  Body: PanelBody,
});
