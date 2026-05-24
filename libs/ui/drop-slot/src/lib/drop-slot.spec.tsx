import { render, screen } from '@testing-library/react';
import { DropIndicator } from './drop-indicator';

describe('DropIndicator', () => {
  it('renders with shell-drop-slot class', () => {
    render(<DropIndicator data-testid="slot" />);
    expect(screen.getByTestId('slot').className).toContain('shell-drop-slot');
  });

  it('sets data-over when isOver is true', () => {
    render(<DropIndicator data-testid="slot" isOver />);
    expect(screen.getByTestId('slot').dataset.over).toBe('true');
  });

  it('sets data-can-drop when canDrop is true', () => {
    render(<DropIndicator data-testid="slot" isOver canDrop />);
    expect(screen.getByTestId('slot').dataset.canDrop).toBe('true');
  });

  it('sets data-rejected when isRejected is true', () => {
    render(<DropIndicator data-testid="slot" isOver isRejected />);
    expect(screen.getByTestId('slot').dataset.rejected).toBe('true');
  });

  it('does not set data attributes when props are false', () => {
    render(<DropIndicator data-testid="slot" />);
    const el = screen.getByTestId('slot');
    expect(el.dataset.over).toBeUndefined();
    expect(el.dataset.canDrop).toBeUndefined();
    expect(el.dataset.rejected).toBeUndefined();
  });

  it('merges className', () => {
    render(<DropIndicator data-testid="slot" className="custom" />);
    const el = screen.getByTestId('slot');
    expect(el.className).toContain('shell-drop-slot');
    expect(el.className).toContain('custom');
  });

  it('renders children', () => {
    render(
      <DropIndicator data-testid="slot">
        <span>Drop here</span>
      </DropIndicator>,
    );
    expect(screen.getByText('Drop here')).toBeTruthy();
  });
});
