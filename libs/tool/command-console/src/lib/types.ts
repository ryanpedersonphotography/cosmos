import type * as React from 'react';

export type ConsoleEntryKind = 'input' | 'output' | 'error' | 'system';

export interface ConsoleEntry {
  id: number;
  kind: ConsoleEntryKind;
  content: React.ReactNode;
  timestamp: number;
}

export interface ConsoleCommand {
  id: string;
  description: string;
  run: (args: string[]) => React.ReactNode | Promise<React.ReactNode>;
}

export interface CommandConsoleParams {
  instanceId: string;
}
