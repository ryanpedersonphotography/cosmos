import * as React from 'react';
import { Dialog, useActiveView, useCommandRegistry, useDialog, useKeybinding } from 'shell-system';

const PALETTE_OPEN = 'palette.open';

/**
 * Cmd+K command palette. The keybinding dispatches the `palette.open`
 * command, which this component registers on mount; the command toggles
 * the dialog so the same shortcut opens and closes it.
 *
 * Gating: commands with a `when` predicate are evaluated against the
 * current active view (set by `useActiveView`). Gated-out commands stay
 * in the list, sorted to the bottom and rendered dimmed — the user sees
 * what exists and why it's currently unavailable instead of having the
 * list silently shrink. Resolves the original A18 fork from the roadmap.
 */
export function CommandPalette() {
  const dialog = useDialog();
  const { commands, run, register } = useCommandRegistry();
  const { activeViewId } = useActiveView();
  const [query, setQuery] = React.useState('');

  // `dialog` is a fresh object per render but `dialog.toggle` is stable;
  // route the run thunk through a ref so the effect can re-register only
  // when `register` identity changes (which it doesn't, post-mount).
  const dialogRef = React.useRef(dialog);
  dialogRef.current = dialog;

  React.useEffect(() => {
    return register({
      id: PALETTE_OPEN,
      title: 'Open Command Palette',
      shortcut: 'Cmd+K',
      run: () => {
        dialogRef.current.toggle();
      },
    });
  }, [register]);

  useKeybinding({ key: 'Cmd+K', command: PALETTE_OPEN });

  React.useEffect(() => {
    if (!dialog.open) setQuery('');
  }, [dialog.open]);

  if (!dialog.open) return null;

  const all = Object.values(commands);
  const q = query.trim().toLowerCase();
  const matched = q ? all.filter((c) => c.title.toLowerCase().includes(q)) : all;
  const enabled = matched.filter((c) => (c.when ? c.when() : true));
  const gated = matched.filter((c) => (c.when ? !c.when() : false));

  const handlePick = (id: string) => {
    void run(id);
    if (id !== PALETTE_OPEN) dialog.hide();
  };

  return (
    <Dialog
      {...dialog.getDialogProps()}
      backdropProps={dialog.getBackdropProps()}
      aria-label="Command palette"
      className="showcase-palette"
    >
      <input
        autoFocus
        className="showcase-palette-input"
        placeholder={`Search commands… (active: ${activeViewId ?? 'none'})`}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
        }}
      />
      {matched.length === 0 ? (
        <div className="showcase-palette-empty">No commands match “{query}”.</div>
      ) : (
        <ul className="showcase-palette-list">
          {[...enabled, ...gated].map((c) => {
            const isGated = c.when ? !c.when() : false;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  className="showcase-palette-row"
                  data-gated={isGated ? 'true' : 'false'}
                  disabled={isGated}
                  onClick={() => {
                    handlePick(c.id);
                  }}
                >
                  {c.icon ? <span aria-hidden>{c.icon}</span> : null}
                  <span>{c.title}</span>
                  {c.shortcut ? (
                    <kbd className="showcase-palette-shortcut">{c.shortcut}</kbd>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
