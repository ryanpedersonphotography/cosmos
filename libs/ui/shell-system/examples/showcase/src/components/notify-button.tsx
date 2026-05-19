import { Toolbar, useToast } from 'shell-system';

/**
 * Toolbar item that pushes an info-level toast through the `<Toaster>`
 * outlet. Demonstrates that `useToast()` reads context populated by
 * `<Toaster>` and can therefore push from anywhere in the tree.
 */
export function NotifyButton() {
  const { push } = useToast();
  return (
    <Toolbar.Item
      onClick={() => {
        push({ title: 'Saved', description: 'Workspace state was persisted.' });
      }}
    >
      Notify
    </Toolbar.Item>
  );
}
