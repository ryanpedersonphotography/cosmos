import type { DropIndicatorProps } from './types';
import './drop-slot.css';

function cx(...values: (string | undefined | null | false)[]): string {
  return values.filter(Boolean).join(' ');
}

export function DropIndicator({
  isOver,
  canDrop,
  isRejected,
  className,
  ref,
  children,
  ...props
}: DropIndicatorProps) {
  return (
    <div
      ref={ref}
      data-over={isOver || undefined}
      data-can-drop={canDrop || undefined}
      data-rejected={isRejected || undefined}
      className={cx('shell-drop-slot', className)}
      {...props}
    >
      {children}
    </div>
  );
}
