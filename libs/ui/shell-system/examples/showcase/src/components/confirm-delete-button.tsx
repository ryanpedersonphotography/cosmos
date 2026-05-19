import { Dialog, Toolbar, useDialog } from 'shell-system';

/**
 * Toolbar item that opens a modal confirm-delete dialog. Cancel and
 * Delete both call `hide()` and the dialog closes; the backdrop click
 * and Escape also dismiss per `useDialog`'s defaults.
 */
export function ConfirmDeleteButton() {
  const dialog = useDialog();
  return (
    <>
      <Toolbar.Item {...dialog.getTriggerProps()}>Delete…</Toolbar.Item>
      {dialog.open ? (
        <Dialog
          {...dialog.getDialogProps()}
          backdropProps={dialog.getBackdropProps()}
          aria-label="Confirm delete"
        >
          <h2 style={{ marginTop: 0 }}>Delete this thing?</h2>
          <p>Are you sure you want to delete this item? This action cannot be undone.</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" onClick={dialog.hide}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                dialog.hide();
              }}
            >
              Delete
            </button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}
