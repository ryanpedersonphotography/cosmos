import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Panel, PanelAction } from '@/panel';

describe('Panel', () => {
  it('renders header (icon + title + actions) and body', () => {
    render(
      <Panel>
        <Panel.Header
          icon={<span data-testid="icon">📁</span>}
          title="Files"
          actions={<PanelAction aria-label="Refresh">⟳</PanelAction>}
        />
        <Panel.Body data-testid="body">tool content</Panel.Body>
      </Panel>,
    );

    expect(screen.getByTestId('icon')).toBeInTheDocument();
    expect(screen.getByText('Files')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
    expect(screen.getByTestId('body')).toHaveTextContent('tool content');
  });

  it('applies data-tone for each variant', () => {
    const { rerender, container } = render(<Panel tone="default" />);
    expect(container.querySelector('.shell-panel')).toHaveAttribute('data-tone', 'default');

    rerender(<Panel tone="muted" />);
    expect(container.querySelector('.shell-panel')).toHaveAttribute('data-tone', 'muted');

    rerender(<Panel tone="accent" />);
    expect(container.querySelector('.shell-panel')).toHaveAttribute('data-tone', 'accent');
  });

  it('falls back to header children when title is omitted', () => {
    render(
      <Panel>
        <Panel.Header>Inline Heading</Panel.Header>
      </Panel>,
    );
    expect(screen.getByText('Inline Heading')).toBeInTheDocument();
  });

  it('passes flush + noScroll to the body via data attributes', () => {
    render(
      <Panel>
        <Panel.Body flush noScroll data-testid="body" />
      </Panel>,
    );
    const body = screen.getByTestId('body');
    expect(body).toHaveAttribute('data-flush', 'true');
    expect(body).toHaveAttribute('data-noscroll', 'true');
  });
});

describe('PanelAction', () => {
  it('renders a button with the required aria-label', () => {
    render(<PanelAction aria-label="Close" icon="×" />);
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('fires onClick when activated', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <PanelAction aria-label="Save" onClick={onClick}>
        S
      </PanelAction>,
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
