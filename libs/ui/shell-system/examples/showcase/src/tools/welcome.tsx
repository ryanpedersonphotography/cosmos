import type { DockTool } from 'shell-system';

export interface WelcomeParams {
  greeting?: string;
}

export const WelcomeTool: DockTool<WelcomeParams> = ({ params }) => {
  const greeting = params?.greeting ?? 'Welcome to the shell-system showcase.';
  return (
    <div className="showcase-tool">
      <h2 style={{ marginTop: 0 }}>{greeting}</h2>
      <p>
        This screen exercises every primitive in <code>shell-system</code> at once. Each panel is a
        tool; the toolbar adds and removes them; the right rail houses an inspector and a
        collapsible icons gallery; the footer reports active view.
      </p>
      <p>
        Press <kbd>Cmd</kbd> + <kbd>K</kbd> (or <kbd>Ctrl</kbd> + <kbd>K</kbd>) to open the command
        palette.
      </p>
    </div>
  );
};
