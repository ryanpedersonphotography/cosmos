/**
 * Public surface for the headless active-view primitive (Phase 1.3).
 *
 * Bridges dockview's `onDidActivePanelChange` into a stable
 * `activeViewId: string | null` consumers can compose into `useKeybinding`
 * `when` clauses, command-palette filters, and context-menu predicates.
 */

export { ActiveViewProvider, ActiveViewContext } from './active-view-context';
export { useActiveView } from './use-active-view';
export type {
  ActiveViewContextValue,
  ActiveViewProviderProps,
  UseActiveViewResult,
} from './types';
