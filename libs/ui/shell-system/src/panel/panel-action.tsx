import * as React from 'react';
import { cx } from '../internal/cx';

export interface PanelActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required accessible label — PanelAction buttons are icon-only. */
  'aria-label': string;
  /** Icon (typically a 14px svg). */
  icon?: React.ReactNode;
}

/**
 * PanelAction — the small icon-button used inside `<Panel.Header />`'s
 * `actions` slot. Always requires an `aria-label` because the button is
 * icon-only.
 *
 * @example
 *   <PanelAction aria-label="Refresh" icon={<RotateCw />} onClick={refresh} />
 */
export const PanelAction = React.forwardRef<HTMLButtonElement, PanelActionProps>(
  function PanelAction({ icon, className, type = 'button', children, ...props }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        className={cx('shell-panel-action', className)}
        {...props}
      >
        {icon ?? children}
      </button>
    );
  },
);
