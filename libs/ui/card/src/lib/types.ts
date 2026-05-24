import type * as React from 'react';

export type CardVariant = 'default' | 'outlined' | 'elevated';
export type CardSize = 'sm' | 'default' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  size?: CardSize;
  /**
   * Visual-only. Sets `data-interactive` for CSS hover/focus/active styles
   * (cursor: pointer, background shifts, shadow lifts).
   *
   * Does NOT add `role`, `tabIndex`, or keyboard handlers.
   * For an interactive card, wrap in a native `<button>` or `<a>`,
   * or use proper ARIA containers (`role="listbox"` + `role="option"`)
   * for selectable lists.
   */
  interactive?: boolean;
  /**
   * Visual-only. Sets `data-selected` for CSS accent-ring styling.
   *
   * Does NOT set `aria-selected`. For selectable lists, use
   * `role="listbox"` on the container and `role="option"` with
   * `aria-selected` on each item element.
   */
  selected?: boolean;
  ref?: React.Ref<HTMLDivElement>;
}

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  ref?: React.Ref<HTMLHeadingElement>;
}

export interface CardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  ref?: React.Ref<HTMLParagraphElement>;
}

export interface CardActionProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}

export interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}

export interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
}

export interface CardCoverProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  alt: string;
  ref?: React.Ref<HTMLImageElement>;
}
