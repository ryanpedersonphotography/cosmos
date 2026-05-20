import * as React from 'react';
import { cx } from '../internal/cx';

/**
 * Props shared by every icon primitive.
 *
 * Icons are inline SVG drawn against a 16-unit viewBox. Their rendered size
 * comes from the `.shell-icon` class (`var(--shell-icon-size, var(--shell-space-16))`),
 * not from `width`/`height` attributes — so we deliberately omit `children`
 * and accept every other `SVGAttributes` field. Color comes from
 * `currentColor` on the `fill`/`stroke` of each path; consumers theme an
 * icon by setting `color` on it or any ancestor.
 *
 * Icons default to `aria-hidden="true"` because they are decorative;
 * consumers that want an icon to carry semantic meaning override the
 * attribute and pass an `aria-label`.
 */
export type IconProps = Omit<React.SVGAttributes<SVGSVGElement>, 'children'>;

/**
 * Shared shell for every icon — sets the viewBox, default `aria-hidden`,
 * and merges `shell-icon` with any consumer className. Each named export
 * supplies its own SVG primitives as the `paths` child set.
 *
 * Local helper, not exported — the public surface is the 11 named icon
 * components below.
 */
const IconShell = React.forwardRef<SVGSVGElement, IconProps & { paths: React.ReactNode }>(
  function IconShell({ paths, className, 'aria-hidden': ariaHidden = true, ...rest }, ref) {
    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: icons default to aria-hidden="true" (decorative); consumers that want a semantic icon pass aria-hidden={false} + aria-label, satisfying the accessible-name requirement at the consumer site rather than at every primitive.
      <svg
        ref={ref}
        viewBox="0 0 16 16"
        aria-hidden={ariaHidden}
        className={cx('shell-icon', className)}
        {...rest}
      >
        {paths}
      </svg>
    );
  },
);

/** Gear / settings affordance. */
export const Gear = React.forwardRef<SVGSVGElement, IconProps>(function Gear(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <>
          <circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M8 1.5v2M8 12.5v2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M1.5 8h2M12.5 8h2M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      }
    />
  );
});

/** Kebab / overflow menu (three vertical dots). */
export const Kebab = React.forwardRef<SVGSVGElement, IconProps>(function Kebab(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <>
          <circle cx="8" cy="3.5" r="1.25" fill="currentColor" />
          <circle cx="8" cy="8" r="1.25" fill="currentColor" />
          <circle cx="8" cy="12.5" r="1.25" fill="currentColor" />
        </>
      }
    />
  );
});

/** Disclosure chevron pointing down. */
export const ChevronDown = React.forwardRef<SVGSVGElement, IconProps>(
  function ChevronDown(props, ref) {
    return (
      <IconShell
        ref={ref}
        {...props}
        paths={
          <path
            d="M4 6l4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        }
      />
    );
  },
);

/** Disclosure chevron pointing right. */
export const ChevronRight = React.forwardRef<SVGSVGElement, IconProps>(
  function ChevronRight(props, ref) {
    return (
      <IconShell
        ref={ref}
        {...props}
        paths={
          <path
            d="M6 4l4 4-4 4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        }
      />
    );
  },
);

/** Close / dismiss (X). */
export const Close = React.forwardRef<SVGSVGElement, IconProps>(function Close(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <path
          d="M4 4l8 8M12 4l-8 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      }
    />
  );
});

/** Plus / add. */
export const Plus = React.forwardRef<SVGSVGElement, IconProps>(function Plus(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <path
          d="M8 3v10M3 8h10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      }
    />
  );
});

/** Refresh / reload (circular arrow). */
export const Refresh = React.forwardRef<SVGSVGElement, IconProps>(function Refresh(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <>
          <path
            d="M13 8a5 5 0 1 1-1.46-3.54"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M13 2.5V5h-2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      }
    />
  );
});

/** Drag handle (two rows of dots, like a grip). */
export const DragHandle = React.forwardRef<SVGSVGElement, IconProps>(
  function DragHandle(props, ref) {
    return (
      <IconShell
        ref={ref}
        {...props}
        paths={
          <>
            <circle cx="6" cy="4" r="1" fill="currentColor" />
            <circle cx="10" cy="4" r="1" fill="currentColor" />
            <circle cx="6" cy="8" r="1" fill="currentColor" />
            <circle cx="10" cy="8" r="1" fill="currentColor" />
            <circle cx="6" cy="12" r="1" fill="currentColor" />
            <circle cx="10" cy="12" r="1" fill="currentColor" />
          </>
        }
      />
    );
  },
);

/** Folder. */
export const Folder = React.forwardRef<SVGSVGElement, IconProps>(function Folder(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <path
          d="M2 4.5a1 1 0 0 1 1-1h3.5l1.5 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4.5z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      }
    />
  );
});

/** Info (circle with i). */
export const Info = React.forwardRef<SVGSVGElement, IconProps>(function Info(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M8 7.25v4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="8" cy="5" r="0.85" fill="currentColor" />
        </>
      }
    />
  );
});

/** Play (right-pointing triangle). */
export const Play = React.forwardRef<SVGSVGElement, IconProps>(function Play(props, ref) {
  return (
    <IconShell
      ref={ref}
      {...props}
      paths={
        <path
          d="M5 3.5v9l7-4.5-7-4.5z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      }
    />
  );
});
