import * as React from 'react';
import { cx } from '../internal/cx';
import { Slot } from '../internal/slot';

export interface PanelActionProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required accessible label — PanelAction buttons are icon-only. */
  'aria-label': string;
  /** Icon (typically a 14px svg). */
  icon?: React.ReactNode;
  /**
   * When true, render the single child element (with action classes merged)
   * instead of a default `<button>`. The child supplies its own content;
   * `icon` is ignored in this mode.
   */
  asChild?: boolean;
}

/**
 * PanelAction — the small icon-button used inside `<Panel.Header />`'s
 * `actions` slot. Always requires an `aria-label` because the button is
 * icon-only.
 *
 * @example
 *   <PanelAction aria-label="Refresh" icon={<RotateCw />} onClick={refresh} />
 *
 * @example asChild
 *   <PanelAction asChild aria-label="Open settings">
 *     <Link to="/settings"><GearIcon /></Link>
 *   </PanelAction>
 */
export const PanelAction = React.forwardRef<HTMLButtonElement, PanelActionProps>(
  function PanelAction(
    { asChild, icon, className, type = 'button', children, ...props },
    ref,
  ) {
    if (asChild) {
      return (
        <Slot
          ref={ref}
          className={cx('shell-panel-action', className)}
          {...(props as React.HTMLAttributes<HTMLElement>)}
        >
          {children}
        </Slot>
      );
    }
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
