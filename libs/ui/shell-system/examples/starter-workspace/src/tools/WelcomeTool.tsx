import type { DockTool } from 'shell-system';

export const WelcomeTool: DockTool = () => (
  <div style={{ padding: '1rem' }} data-testid="welcome-tool">
    <h2>Welcome to your starter workspace.</h2>
    <p>
      This is a panel rendered as a tool. Click <code>+ Open Notes</code> in the toolbar to add
      another panel at runtime.
    </p>
    <p>
      Source: <code>src/tools/WelcomeTool.tsx</code>.
    </p>
  </div>
);
