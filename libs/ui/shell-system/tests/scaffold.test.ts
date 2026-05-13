import { describe, it, expect } from 'vitest';

describe('scaffold', () => {
  it('vitest + jsdom pipeline is wired', () => {
    expect(document.createElement('div')).toBeInstanceOf(HTMLElement);
  });
});
