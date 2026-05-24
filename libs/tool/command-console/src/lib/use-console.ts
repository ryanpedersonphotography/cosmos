import { useState, useRef, useCallback } from 'react';
import type { ConsoleEntry, ConsoleCommand, ConsoleEntryKind } from './types';

export interface UseConsoleOptions {
  commands: Record<string, ConsoleCommand>;
  maxEntries?: number;
  maxHistory?: number;
}

export interface UseConsoleResult {
  entries: ConsoleEntry[];
  history: string[];
  historyIndex: number;
  push: (kind: ConsoleEntryKind, content: React.ReactNode) => void;
  execute: (input: string) => Promise<void>;
  clear: () => void;
  historyUp: () => string | null;
  historyDown: () => string | null;
  completions: (prefix: string) => string[];
}

export function useConsole(options: UseConsoleOptions): UseConsoleResult {
  const { commands, maxEntries = 500, maxHistory = 500 } = options;
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const nextEntryIdRef = useRef(1);
  const commandsRef = useRef(commands);
  commandsRef.current = commands;

  const push = useCallback(
    (kind: ConsoleEntryKind, content: React.ReactNode) => {
      setEntries((prev) => {
        const entry: ConsoleEntry = {
          id: nextEntryIdRef.current++,
          kind,
          content,
          timestamp: Date.now(),
        };
        const next = [...prev, entry];
        return next.length > maxEntries ? next.slice(-maxEntries) : next;
      });
    },
    [maxEntries],
  );

  const execute = useCallback(
    async (input: string) => {
      const trimmed = input.trim();
      if (!trimmed) return;

      push('input', trimmed);
      setHistory((prev) => {
        const next = [...prev, trimmed];
        return next.length > maxHistory ? next.slice(-maxHistory) : next;
      });
      setHistoryIndex(-1);

      if (!trimmed.startsWith('/')) {
        push('output', trimmed);
        return;
      }

      const parts = trimmed.slice(1).split(/\s+/);
      const cmdName = parts[0];
      const args = parts.slice(1);

      const cmd = commandsRef.current[cmdName];
      if (!cmd) {
        push('error', `Unknown command: /${cmdName}. Type /help for available commands.`);
        return;
      }

      try {
        const result = await cmd.run(args);
        if (result != null) {
          push('output', result);
        }
      } catch (err) {
        push('error', `Error: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [push, maxHistory],
  );

  const clear = useCallback(() => {
    setEntries([]);
  }, []);

  const historyUp = useCallback(() => {
    if (history.length === 0) return null;
    const newIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
    setHistoryIndex(newIndex);
    return history[newIndex];
  }, [history, historyIndex]);

  const historyDown = useCallback(() => {
    if (historyIndex === -1) return null;
    const newIndex = historyIndex + 1;
    if (newIndex >= history.length) {
      setHistoryIndex(-1);
      return '';
    }
    setHistoryIndex(newIndex);
    return history[newIndex];
  }, [history, historyIndex]);

  const completions = useCallback(
    (prefix: string): string[] => {
      if (!prefix.startsWith('/')) return [];
      const partial = prefix.slice(1).toLowerCase();
      return Object.keys(commandsRef.current)
        .filter((id) => id.toLowerCase().startsWith(partial))
        .sort();
    },
    [],
  );

  return {
    entries,
    history,
    historyIndex,
    push,
    execute,
    clear,
    historyUp,
    historyDown,
    completions,
  };
}
