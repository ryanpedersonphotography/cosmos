import { useState, useRef, useCallback, useEffect, useMemo, useId } from 'react';
import { Panel, useCommandRegistry } from '@cosmos/shell-system';
import { useConsole } from './use-console';
import type { ConsoleCommand, CommandConsoleParams } from './types';
import './command-console.css';

export function CommandConsoleComponent({
  params: _params,
}: {
  params?: CommandConsoleParams;
}) {
  const { commands: registryCommands } = useCommandRegistry();
  const listboxId = useId();

  const builtinCommands = useMemo<Record<string, ConsoleCommand>>(() => ({
    help: {
      id: 'help',
      description: 'Show available commands',
      run: () => {
        const lines: string[] = ['Available commands:', ''];
        for (const [name, cmd] of Object.entries(allCommandsRef.current)) {
          lines.push(`  /${name} — ${cmd.description}`);
        }
        lines.push('');
        lines.push('Registry commands (from shell-system):');
        for (const [id, desc] of Object.entries(registryCommands)) {
          lines.push(`  ${id} — ${desc.title}`);
        }
        return lines.join('\n');
      },
    },
    clear: {
      id: 'clear',
      description: 'Clear console output',
      run: () => {
        consoleMethods.current?.clear();
        return null;
      },
    },
    commands: {
      id: 'commands',
      description: 'List registered shell commands',
      run: () => {
        const lines = Object.entries(registryCommands).map(
          ([id, desc]) => `  ${id}${desc.shortcut ? ` (${desc.shortcut})` : ''} — ${desc.title}`,
        );
        return lines.length > 0 ? lines.join('\n') : 'No commands registered.';
      },
    },
    run: {
      id: 'run',
      description: 'Run a shell-system command: /run <command-id> [args...]',
      run: async (args) => {
        const [cmdId, ...cmdArgs] = args;
        if (!cmdId) return 'Usage: /run <command-id> [args...]';
        const desc = registryCommands[cmdId];
        if (!desc) return `Unknown command: ${cmdId}`;
        if (desc.when && !desc.when()) return `Command "${cmdId}" is not available in current context.`;
        try {
          await desc.run(cmdArgs.length > 0 ? cmdArgs : undefined);
          return `Executed: ${cmdId}`;
        } catch (err) {
          throw new Error(`Command "${cmdId}" failed: ${err instanceof Error ? err.message : String(err)}`);
        }
      },
    },
    echo: {
      id: 'echo',
      description: 'Echo text back to the console',
      run: (args) => args.join(' ') || '',
    },
  }), [registryCommands]);

  const allCommands = builtinCommands;
  const allCommandsRef = useRef(allCommands);
  allCommandsRef.current = allCommands;

  const console_ = useConsole({ commands: allCommands });
  const consoleMethods = useRef(console_);
  consoleMethods.current = console_;

  const [input, setInput] = useState('');
  const [acIndex, setAcIndex] = useState(-1);
  const [showAc, setShowAc] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const { completions } = console_;
  const acResults = useMemo(
    () => (showAc ? completions(input) : []),
    [showAc, input, completions],
  );

  const entryCount = console_.entries.length;
  useEffect(() => {
    const el = outputRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entryCount]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (showAc && acIndex >= 0 && acResults[acIndex]) {
          setInput(`/${acResults[acIndex]}`);
          setShowAc(false);
          setAcIndex(-1);
          return;
        }
        void consoleMethods.current.execute(input);
        setInput('');
        setShowAc(false);
        setAcIndex(-1);
      } else if (e.key === 'Tab' && !e.shiftKey) {
        if (acResults.length === 0 && !showAc) return;
        e.preventDefault();
        if (!showAc) {
          const matches = consoleMethods.current.completions(input);
          if (matches.length === 0) return;
          setShowAc(true);
          setAcIndex(0);
          setInput(`/${matches[0]}`);
          return;
        }
        if (acResults.length > 0) {
          const next = (acIndex + 1) % acResults.length;
          setAcIndex(next);
          setInput(`/${acResults[next]}`);
        }
      } else if (e.key === 'ArrowUp') {
        if (showAc) {
          e.preventDefault();
          const next = acIndex <= 0 ? acResults.length - 1 : acIndex - 1;
          setAcIndex(next);
          setInput(`/${acResults[next]}`);
          return;
        }
        e.preventDefault();
        const prev = consoleMethods.current.historyUp();
        if (prev !== null) setInput(prev);
      } else if (e.key === 'ArrowDown') {
        if (showAc) {
          e.preventDefault();
          const next = acIndex >= acResults.length - 1 ? 0 : acIndex + 1;
          setAcIndex(next);
          setInput(`/${acResults[next]}`);
          return;
        }
        e.preventDefault();
        const next = consoleMethods.current.historyDown();
        if (next !== null) setInput(next);
      } else if (e.key === 'Escape') {
        setShowAc(false);
        setAcIndex(-1);
      }
    },
    [input, showAc, acIndex, acResults],
  );

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    setShowAc(e.target.value.startsWith('/') && e.target.value.length > 1);
    setAcIndex(-1);
  }, []);

  const activeDescendant = showAc && acIndex >= 0 ? `${listboxId}-opt-${acIndex}` : undefined;

  return (
    <Panel>
      <Panel.Header title="Console" />
      <Panel.Body flush noScroll>
        <div className="shell-console">
          <div ref={outputRef} className="shell-console-output" role="log" aria-live="polite">
            {console_.entries.length === 0 && (
              <div className="shell-console-entry" data-kind="system">
                Type /help for available commands.
              </div>
            )}
            {console_.entries.map((entry) => (
              <div key={entry.id} className="shell-console-entry" data-kind={entry.kind}>
                {entry.content}
              </div>
            ))}
          </div>
          <div style={{ position: 'relative' }}>
            {showAc && acResults.length > 0 && (
              <div
                className="shell-console-autocomplete"
                role="listbox"
                id={listboxId}
                aria-label="Command completions"
              >
                {acResults.map((name, i) => (
                  <div
                    key={name}
                    id={`${listboxId}-opt-${i}`}
                    className="shell-console-autocomplete-item"
                    role="option"
                    aria-selected={i === acIndex}
                    data-selected={i === acIndex || undefined}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setInput(`/${name}`);
                      setShowAc(false);
                      setAcIndex(-1);
                      inputRef.current?.focus();
                    }}
                  >
                    /{name}
                    <span style={{ marginLeft: 12, opacity: 0.5 }}>
                      {allCommands[name]?.description ?? ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="shell-console-input-row">
              <span className="shell-console-prompt" aria-hidden="true">&gt;</span>
              <input
                ref={inputRef}
                className="shell-console-input"
                value={input}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                placeholder="/command or text..."
                autoComplete="off"
                spellCheck={false}
                aria-label="Console input"
                role="combobox"
                aria-expanded={showAc && acResults.length > 0}
                aria-controls={showAc ? listboxId : undefined}
                aria-activedescendant={activeDescendant}
                aria-autocomplete="list"
              />
            </div>
          </div>
        </div>
      </Panel.Body>
    </Panel>
  );
}
