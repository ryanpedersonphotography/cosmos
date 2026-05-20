/**
 * Public surface for the sheet primitive.
 *
 * Headless hook (`useSheet`) + styled outlet (`<Sheet>`). Composes
 * `useDisclosure` for open/close state and adds sheet-specific outputs:
 * focus-trap container ref, restore-focus ref, sheet-prop bundler,
 * backdrop-prop bundler. Hand-rolled focus-trap + outside-content
 * inertness — no Radix / Headless UI / Ariakit / react-aria per
 * AGENTS.md:20.
 *
 * Modal-only in v1. A non-modal mode (no backdrop, no inert, focus-trap
 * still active) is documented as a future extension.
 *
 * Sibling-isolation note: `focus-trap.ts` and `inert-outside-content.ts`
 * duplicate the Dialog primitive's equivalents. When a third consumer
 * needs either utility, lift to `src/internal/` and update both
 * primitives' import paths.
 */

export { useSheet } from './use-sheet';
export { Sheet } from './sheet';
export type {
  UseSheetOptions,
  UseSheetResult,
  UseSheetTriggerProps,
  UseSheetProps,
  UseSheetBackdropProps,
  SheetProps,
  SheetPlacement,
} from './types';
