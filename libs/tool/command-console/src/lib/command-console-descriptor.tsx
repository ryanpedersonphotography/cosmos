import { lazy, Suspense } from 'react';
import { defineTool } from '@cosmos/shell-system';
import type { CommandConsoleParams } from './types';

const LazyComponent = lazy(() =>
  import('./command-console-component').then((m) => ({ default: m.CommandConsoleComponent })),
);

function CommandConsoleLazy(props: { params?: CommandConsoleParams }) {
  return <Suspense fallback={null}><LazyComponent {...props} /></Suspense>;
}

export const commandConsoleTool = defineTool<CommandConsoleParams>({
  id: 'command-console',
  label: 'Console',
  description: 'Slash command console — run /commands to interact with the app, query data, and execute shell-system commands.',
  Component: CommandConsoleLazy,
});
