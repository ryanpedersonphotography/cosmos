import type * as React from 'react';
import { Dialog, useDialog } from 'shell-system';

/**
 * `/dialog` — Playwright smoke route for `useDialog` + `<Dialog>`.
 *
 * Mounts a confirm-delete-style scenario:
 *   - Trigger button outside the dialog.
 *   - Two outside-content siblings that should become inert when open.
 *   - Three focusables inside the dialog for the tab-cycle exercise.
 *
 * The spec asserts:
 *   - `role='dialog'` + `aria-modal='true'` on the container;
 *   - first-focus lands on the first focusable;
 *   - Tab cycles through the focusables and wraps;
 *   - Escape closes the dialog (and restores focus to the trigger);
 *   - backdrop click closes the dialog;
 *   - sibling content has `inert` (chosen A18 strategy) while open and
 *     loses it on close;
 *   - `getComputedStyle().transitionDuration` resolves
 *     `var(--shell-dur-fast)` to its concrete browser value (jsdom can't
 *     do this, hence the Playwright proof).
 */
export function DialogRoute(): React.ReactElement {
  return (
    <main
      style={{
        padding: 24,
        fontFamily: 'system-ui, sans-serif',
        minHeight: '100vh',
      }}
      // Apply theme+mode+style so the dialog-* + motion tokens resolve
      // to concrete values for the Playwright computed-style assertion.
      className="shell-theme-default shell-mode-dark shell-style-voyager"
    >
      <h1>useDialog smoke</h1>
      <DialogDriver />
    </main>
  );
}

function DialogDriver(): React.ReactElement {
  const dialog = useDialog({ defaultOpen: false });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 320 }}>
      <p data-testid="outside-paragraph">
        This paragraph is outside the dialog. It should become inert while the dialog is open.
      </p>
      <button type="button" data-testid="other-sibling">
        other sibling
      </button>
      <button data-testid="dialog-trigger" {...dialog.getTriggerProps()}>
        Open dialog
      </button>
      <p data-testid="dialog-open-state">open={String(dialog.open)}</p>
      {dialog.open ? (
        <Dialog
          {...dialog.getDialogProps()}
          backdropProps={dialog.getBackdropProps()}
          aria-label="Confirm delete"
        >
          <h2>Confirm delete</h2>
          <p>Are you sure you want to delete this item?</p>
          <button type="button" data-testid="dialog-cancel" onClick={dialog.hide}>
            Cancel
          </button>
          <button
            type="button"
            data-testid="dialog-confirm"
            onClick={() => {
              dialog.hide();
            }}
          >
            Delete
          </button>
        </Dialog>
      ) : null}
    </div>
  );
}
