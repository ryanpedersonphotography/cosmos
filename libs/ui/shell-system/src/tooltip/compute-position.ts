import type { ResolvedTooltipPlacement, TooltipPlacement } from './types';

/**
 * Pure positioning math for {@link useTooltip} / `<Tooltip>`.
 *
 * Hand-rolled per AGENTS.md:20 — no Floating UI, no Popper. Reads the
 * anchor's bounding rect + the tooltip's measured dimensions, returns
 * `{ top, left, placement }` for `position: fixed` consumption (viewport
 * coordinates).
 *
 * `'auto'` picks the placement with the most viewport room: compare
 * anchor.top (room above), `viewport.height - anchor.bottom` (room
 * below), anchor.left (room to the left), `viewport.width - anchor.right`
 * (room to the right) — largest wins, ties go to the first declared
 * direction (top > bottom > left > right). No collision-flipping on
 * concrete placements; that would push this module past its ~80 LOC cap.
 *
 * Center-axis math (the axis perpendicular to placement): the tooltip
 * is centered on the anchor's mid-line. Negative values are allowed —
 * `position: fixed` clamps nothing for us; consumers wanting clamping
 * should pass `top`/`left` overrides via `<Tooltip style={…}>`.
 *
 * @public
 */
export function computePosition(
  anchor: HTMLElement,
  tooltip: HTMLElement,
  placement: TooltipPlacement,
  offset: number,
): { top: number; left: number; placement: ResolvedTooltipPlacement } {
  const a = anchor.getBoundingClientRect();
  const t = tooltip.getBoundingClientRect();
  const resolved = placement === 'auto' ? pickAutoPlacement(a) : placement;

  switch (resolved) {
    case 'top':
      return {
        top: a.top - t.height - offset,
        left: a.left + (a.width - t.width) / 2,
        placement: 'top',
      };
    case 'bottom':
      return {
        top: a.bottom + offset,
        left: a.left + (a.width - t.width) / 2,
        placement: 'bottom',
      };
    case 'left':
      return {
        top: a.top + (a.height - t.height) / 2,
        left: a.left - t.width - offset,
        placement: 'left',
      };
    case 'right':
      return {
        top: a.top + (a.height - t.height) / 2,
        left: a.right + offset,
        placement: 'right',
      };
  }
}

function pickAutoPlacement(a: DOMRect): ResolvedTooltipPlacement {
  // Default viewport dimensions when window is unavailable (SSR-shaped
  // call sites). Real consumers always run in the browser; the default
  // keeps the function total.
  const vw = typeof window === 'undefined' ? 0 : window.innerWidth;
  const vh = typeof window === 'undefined' ? 0 : window.innerHeight;
  const room = { top: a.top, bottom: vh - a.bottom, left: a.left, right: vw - a.right };
  const max = Math.max(room.top, room.bottom, room.left, room.right);
  if (room.top === max) return 'top';
  if (room.bottom === max) return 'bottom';
  if (room.left === max) return 'left';
  return 'right';
}
