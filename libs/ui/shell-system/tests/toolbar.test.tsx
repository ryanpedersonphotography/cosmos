import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toolbar } from '@/toolbar';

describe('Toolbar', () => {
  it('renders a toolbar role with aria-orientation', () => {
    render(<Toolbar orientation="vertical" data-testid="t" />);
    const t = screen.getByTestId('t');
    expect(t).toHaveAttribute('role', 'toolbar');
    expect(t).toHaveAttribute('aria-orientation', 'vertical');
  });

  it('applies data-orientation, data-tone, data-size attributes', () => {
    render(<Toolbar orientation="horizontal" tone="elevated" size="thin" data-testid="t" />);
    const t = screen.getByTestId('t');
    expect(t).toHaveAttribute('data-orientation', 'horizontal');
    expect(t).toHaveAttribute('data-tone', 'elevated');
    expect(t).toHaveAttribute('data-size', 'thin');
  });

  it('renders compound parts: Item, Spacer, Divider, Label', () => {
    render(
      <Toolbar>
        <Toolbar.Label>View</Toolbar.Label>
        <Toolbar.Item>Outline</Toolbar.Item>
        <Toolbar.Divider />
        <Toolbar.Spacer />
        <Toolbar.Item iconOnly aria-label="Settings">⚙</Toolbar.Item>
      </Toolbar>,
    );

    expect(screen.getByText('View')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Outline' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute(
      'data-icon',
      'true',
    );
    expect(screen.getAllByRole('separator')).toHaveLength(1);
  });

  it('Toolbar.Item active applies data-active', () => {
    render(
      <Toolbar>
        <Toolbar.Item active>Active</Toolbar.Item>
        <Toolbar.Item>Idle</Toolbar.Item>
      </Toolbar>,
    );
    expect(screen.getByRole('button', { name: 'Active' })).toHaveAttribute(
      'data-active',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Idle' })).not.toHaveAttribute('data-active');
  });

  it('Toolbar.Item is a real button (fires onClick)', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Toolbar>
        <Toolbar.Item onClick={onClick}>Press me</Toolbar.Item>
      </Toolbar>,
    );
    await user.click(screen.getByRole('button', { name: 'Press me' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
