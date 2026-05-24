import { render, screen } from '@testing-library/react';
import { Card } from './card';

describe('Card', () => {
  it('renders with default variant and size', () => {
    render(<Card data-testid="card">content</Card>);
    const el = screen.getByTestId('card');
    expect(el).toBeTruthy();
    expect(el.dataset.variant).toBe('default');
    expect(el.dataset.size).toBe('default');
  });

  it('applies variant and size data attributes', () => {
    render(
      <Card data-testid="card" variant="elevated" size="lg">
        content
      </Card>,
    );
    const el = screen.getByTestId('card');
    expect(el.dataset.variant).toBe('elevated');
    expect(el.dataset.size).toBe('lg');
  });

  it('sets data-interactive without role or tabIndex', () => {
    render(
      <Card data-testid="card" interactive>
        content
      </Card>,
    );
    const el = screen.getByTestId('card');
    expect(el.dataset.interactive).toBe('true');
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('tabindex')).toBeNull();
  });

  it('sets data-selected without aria-selected', () => {
    render(
      <Card data-testid="card" selected>
        content
      </Card>,
    );
    const el = screen.getByTestId('card');
    expect(el.dataset.selected).toBe('true');
    expect(el.getAttribute('aria-selected')).toBeNull();
  });

  it('renders compound sub-components', () => {
    render(
      <Card>
        <Card.Header data-testid="header">
          <Card.Title data-testid="title">Title</Card.Title>
          <Card.Action data-testid="action">...</Card.Action>
        </Card.Header>
        <Card.Description data-testid="desc">Desc</Card.Description>
        <Card.Content data-testid="content">Body</Card.Content>
        <Card.Footer data-testid="footer">Footer</Card.Footer>
      </Card>,
    );
    expect(screen.getByTestId('header')).toBeTruthy();
    expect(screen.getByTestId('title').textContent).toBe('Title');
    expect(screen.getByTestId('desc').textContent).toBe('Desc');
    expect(screen.getByTestId('content').textContent).toBe('Body');
    expect(screen.getByTestId('footer').textContent).toBe('Footer');
  });

  it('renders Card.Cover as an img with required alt', () => {
    render(<Card.Cover data-testid="cover" src="test.jpg" alt="test image" />);
    const img = screen.getByTestId('cover');
    expect(img.tagName).toBe('IMG');
    expect(img.getAttribute('src')).toBe('test.jpg');
    expect(img.getAttribute('alt')).toBe('test image');
  });

  it('uses namespaced shell-card class names', () => {
    render(
      <Card data-testid="card">
        <Card.Header data-testid="header" />
        <Card.Content data-testid="content" />
      </Card>,
    );
    expect(screen.getByTestId('card').className).toContain('shell-card');
    expect(screen.getByTestId('header').className).toContain(
      'shell-card-header',
    );
    expect(screen.getByTestId('content').className).toContain(
      'shell-card-content',
    );
  });

  it('merges className on root', () => {
    render(
      <Card data-testid="card" className="custom">
        content
      </Card>,
    );
    expect(screen.getByTestId('card').className).toContain('shell-card');
    expect(screen.getByTestId('card').className).toContain('custom');
  });

  it('forwards ref', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <Card ref={ref} data-testid="card">
        content
      </Card>,
    );
    expect(ref.current).toBe(screen.getByTestId('card'));
  });
});
