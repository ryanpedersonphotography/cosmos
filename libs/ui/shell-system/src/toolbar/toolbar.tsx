import * as React from 'react';
import { cx } from '../internal/cx';
import { Slot } from '../internal/slot';

export type ToolbarOrientation = 'horizontal' | 'vertical';
export type ToolbarTone = 'default' | 'elevated' | 'accent';
export type ToolbarSize = 'default' | 'thin';

export interface ToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Layout direction. Defaults to `'horizontal'`. */
  orientation?: ToolbarOrientation;
  /** Visual tone. Defaults to `'default'`. */
  tone?: ToolbarTone;
  /** Reduce thickness to `--shell-size-toolbar-thin` (24px). */
  size?: ToolbarSize;
}

export interface ToolbarItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Icon-only item (square, no horizontal padding). */
  iconOnly?: boolean;
  /** Mark the item as the active selection (renders accent tone). */
  active?: boolean;
  /**
   * When true, render the single child element (with toolbar-item classes
   * + state props merged onto it) instead of a default `<button>`. Use to
   * compose with `<a>`, `Next/Link`, react-router `<Link>`, or any
   * framework-specific navigation element while inheriting the styling.
   */
  asChild?: boolean;
}

export interface ToolbarLabelProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Label content. */
  children?: React.ReactNode;
}

/**
 * Toolbar — horizontal or vertical strip of actions.
 *
 * Compose with `Toolbar.Item`, `Toolbar.Spacer`, `Toolbar.Divider`, and
 * `Toolbar.Label`. Items are real `<button>` elements; pass `active` to mark
 * the current selection and `iconOnly` for square icon buttons.
 *
 * @example
 *   <Toolbar orientation="horizontal" tone="default">
 *     <Toolbar.Label>View</Toolbar.Label>
 *     <Toolbar.Item active>Outline</Toolbar.Item>
 *     <Toolbar.Item>Inspector</Toolbar.Item>
 *     <Toolbar.Spacer />
 *     <Toolbar.Divider />
 *     <Toolbar.Item iconOnly aria-label="Settings"><Gear /></Toolbar.Item>
 *   </Toolbar>
 */
function ToolbarRoot({
  orientation = 'horizontal',
  tone = 'default',
  size = 'default',
  className,
  ...props
}: ToolbarProps) {
  return (
    <div
      data-orientation={orientation}
      data-tone={tone}
      data-size={size}
      role="toolbar"
      aria-orientation={orientation}
      className={cx('shell-toolbar', className)}
      {...props}
    />
  );
}

const ToolbarItem = React.forwardRef<HTMLButtonElement, ToolbarItemProps>(
  function ToolbarItem(
    { asChild, iconOnly, active, className, type = 'button', ...props },
    ref,
  ) {
    if (asChild) {
      return (
        <Slot
          ref={ref}
          data-icon={iconOnly ? 'true' : undefined}
          data-active={active ? 'true' : undefined}
          className={cx('shell-toolbar-item', className)}
          {...(props as React.HTMLAttributes<HTMLElement>)}
        />
      );
    }
    return (
      <button
        ref={ref}
        type={type}
        data-icon={iconOnly ? 'true' : undefined}
        data-active={active ? 'true' : undefined}
        className={cx('shell-toolbar-item', className)}
        {...props}
      />
    );
  },
);

function ToolbarSpacer({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={cx('shell-toolbar-spacer', className)} {...props} />;
}

function ToolbarDivider({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      className={cx('shell-toolbar-divider', className)}
      {...props}
    />
  );
}

function ToolbarLabel({ className, ...props }: ToolbarLabelProps) {
  return <span className={cx('shell-toolbar-label', className)} {...props} />;
}

export const Toolbar = Object.assign(ToolbarRoot, {
  Item: ToolbarItem,
  Spacer: ToolbarSpacer,
  Divider: ToolbarDivider,
  Label: ToolbarLabel,
});
