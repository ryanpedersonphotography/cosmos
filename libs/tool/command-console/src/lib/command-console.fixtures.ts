export const defaultParams = { instanceId: 'story-default' };

export const withCommandsParams = { instanceId: 'story-commands' };

export const sampleCommands = [
  { id: 'help', description: 'Show available commands', run: () => 'Available commands: help, echo, clear' },
  { id: 'echo', description: 'Echo back the input', run: (args: string[]) => args.join(' ') },
  { id: 'clear', description: 'Clear the console', run: () => '' },
];
