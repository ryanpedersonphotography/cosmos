/**
 * Public surface for the toast primitive (Phase 1.4).
 *
 * Headless hook (`useToast`) + single styled outlet (`<Toaster>`).
 * Queue is a module-singleton — `useToast` works without a provider,
 * `<Toaster>` mounts the outlet, and a sibling layout is the documented
 * default (see `useToast` JSDoc for the rationale).
 */

export { useToast } from './use-toast';
export { Toaster } from './toaster';
export type {
  ToastDescriptor,
  ToastLevel,
  ToasterProps,
  PushToastInput,
  UseToastResult,
} from './types';
