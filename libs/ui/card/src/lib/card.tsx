import type {
  CardProps,
  CardHeaderProps,
  CardTitleProps,
  CardDescriptionProps,
  CardActionProps,
  CardContentProps,
  CardFooterProps,
  CardCoverProps,
} from './types';
import './card.css';

function cx(...values: (string | undefined | null | false)[]): string {
  return values.filter(Boolean).join(' ');
}

function CardRoot({
  variant = 'default',
  size = 'default',
  interactive = false,
  selected = false,
  className,
  ref,
  ...props
}: CardProps) {
  return (
    <div
      ref={ref}
      data-variant={variant}
      data-size={size}
      data-interactive={interactive || undefined}
      data-selected={selected || undefined}
      className={cx('shell-card', className)}
      {...props}
    />
  );
}

function CardHeader({ className, ref, ...props }: CardHeaderProps) {
  return (
    <div ref={ref} className={cx('shell-card-header', className)} {...props} />
  );
}

function CardTitle({ className, ref, ...props }: CardTitleProps) {
  return (
    <h3 ref={ref} className={cx('shell-card-title', className)} {...props} />
  );
}

function CardDescription({ className, ref, ...props }: CardDescriptionProps) {
  return (
    <p
      ref={ref}
      className={cx('shell-card-description', className)}
      {...props}
    />
  );
}

function CardAction({ className, ref, ...props }: CardActionProps) {
  return (
    <div ref={ref} className={cx('shell-card-action', className)} {...props} />
  );
}

function CardContent({ className, ref, ...props }: CardContentProps) {
  return (
    <div ref={ref} className={cx('shell-card-content', className)} {...props} />
  );
}

function CardFooter({ className, ref, ...props }: CardFooterProps) {
  return (
    <div ref={ref} className={cx('shell-card-footer', className)} {...props} />
  );
}

function CardCover({ className, ref, alt, ...props }: CardCoverProps) {
  return (
    <img
      ref={ref}
      alt={alt}
      className={cx('shell-card-cover', className)}
      {...props}
    />
  );
}

export {
  CardRoot,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
  CardCover,
};

export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Action: CardAction,
  Content: CardContent,
  Footer: CardFooter,
  Cover: CardCover,
});
