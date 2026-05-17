/**
 * Public surface for the dialog primitive (Phase 1.5).
 *
 * Headless hook (`useDialog`) + single styled outlet (`<Dialog>`). Composes
 * `useDisclosure` for open/close state and adds dialog-specific outputs:
 * focus-trap container ref, restore-focus ref, dialog-prop bundler,
 * backdrop-prop bundler. Hand-rolled focus-trap + outside-content inertness
 * — no Radix / Headless UI / Ariakit / react-aria per AGENTS.md:20.
 */

export { useDialog } from './use-dialog';
export { Dialog } from './dialog';
export type {
  UseDialogOptions,
  UseDialogResult,
  UseDialogTriggerProps,
  UseDialogProps,
  UseDialogBackdropProps,
  DialogProps,
} from './types';
