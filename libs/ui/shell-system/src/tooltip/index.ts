/**
 * Public surface for the tooltip primitive (Phase 1.6).
 *
 * Headless hook (`useTooltip`) + single styled outlet (`<Tooltip>`). Wires
 * `aria-describedby` from trigger to tooltip outlet, manages hover (delayed)
 * + focus (immediate) state, and resolves anchored positioning via the
 * hand-rolled {@link computePosition} math. No Floating UI / Popper —
 * hand-rolled per AGENTS.md:20.
 */

export { useTooltip } from './use-tooltip';
export { Tooltip } from './tooltip';
export { computePosition } from './compute-position';
export type {
  UseTooltipOptions,
  UseTooltipResult,
  UseTooltipTriggerProps,
  UseTooltipProps,
  TooltipProps,
  TooltipPlacement,
  ResolvedTooltipPlacement,
} from './types';
