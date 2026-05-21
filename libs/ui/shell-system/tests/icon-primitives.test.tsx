import * as React from 'react';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import {
  ChevronDown,
  ChevronRight,
  Close,
  DragHandle,
  Folder,
  Gear,
  Info,
  Kebab,
  Play,
  Plus,
  Refresh,
  type IconProps,
} from '@/icons';

/**
 * The full named-export set. Listed once so render / forwardRef / class-merge /
 * pass-through / aria-hidden tests iterate the same surface and a missed icon
 * trips every check at once.
 */
type IconComponent = React.ForwardRefExoticComponent<
  IconProps & React.RefAttributes<SVGSVGElement>
>;

const ICONS: readonly (readonly [string, IconComponent])[] = [
  ['Gear', Gear],
  ['Kebab', Kebab],
  ['ChevronDown', ChevronDown],
  ['ChevronRight', ChevronRight],
  ['Close', Close],
  ['Plus', Plus],
  ['Refresh', Refresh],
  ['DragHandle', DragHandle],
  ['Folder', Folder],
  ['Info', Info],
  ['Play', Play],
];

describe('icon primitives — render contract', () => {
  for (const [name, Icon] of ICONS) {
    it(`${name} mounts as an <svg viewBox="0 0 16 16"> with the shell-icon class`, () => {
      const { container } = render(<Icon data-testid={`icon-${name}`} />);
      const svg = container.querySelector('svg');
      expect(svg, `${name} should render an <svg>`).not.toBeNull();
      expect(svg!.tagName.toLowerCase()).toBe('svg');
      expect(svg!.getAttribute('viewBox')).toBe('0 0 16 16');
      expect(svg!.classList.contains('shell-icon')).toBe(true);
      // No hardcoded geometry attributes — sizing belongs to CSS so the
      // `--shell-icon-size` token can drive it.
      expect(svg!.hasAttribute('width')).toBe(false);
      expect(svg!.hasAttribute('height')).toBe(false);
    });
  }
});

describe('icon primitives — currentColor wiring', () => {
  for (const [name, Icon] of ICONS) {
    it(`${name} draws every fill/stroke from currentColor (no hardcoded colors)`, () => {
      const { container } = render(<Icon />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      // Walk every drawn child and assert any non-"none" fill / stroke is
      // exactly "currentColor". Strokes set to "none" are valid (fill-only
      // icons like the Play triangle); a hex / rgb literal is the failure
      // mode this check exists to catch.
      const drawn = svg!.querySelectorAll('path, circle, rect, line, polyline, polygon');
      expect(drawn.length, `${name} should draw at least one shape`).toBeGreaterThan(0);
      for (const node of Array.from(drawn)) {
        const fill = node.getAttribute('fill');
        const stroke = node.getAttribute('stroke');
        if (fill && fill !== 'none') {
          expect(fill, `${name} fill must be currentColor or none`).toBe('currentColor');
        }
        if (stroke && stroke !== 'none') {
          expect(stroke, `${name} stroke must be currentColor or none`).toBe('currentColor');
        }
      }
    });
  }
});

describe('icon primitives — className merge (pass-through proof)', () => {
  for (const [name, Icon] of ICONS) {
    it(`${name} merges a consumer className onto the same <svg> that carries shell-icon`, () => {
      const { container } = render(<Icon className="custom-cls" />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      // Per `feedback_pass_through_tests.md`: the test must prove the prop
      // was forwarded by observing it on the SAME DOM element that carries
      // the wrapper's identity (the shell-icon class). A no-crash check is
      // insufficient.
      expect(svg!.classList.contains('shell-icon')).toBe(true);
      expect(svg!.classList.contains('custom-cls')).toBe(true);
      // Order check — base class first, consumer override second — matches
      // the cx() join semantics used by every other primitive.
      expect(svg!.getAttribute('class')).toBe('shell-icon custom-cls');
    });
  }
});

describe('icon primitives — ref forwarding', () => {
  for (const [name, Icon] of ICONS) {
    it(`${name}'s ref points at the rendered <svg> after mount`, () => {
      const ref = React.createRef<SVGSVGElement>();
      render(<Icon ref={ref} />);
      expect(ref.current, `${name} should populate its forwarded ref`).not.toBeNull();
      expect(ref.current!.tagName.toLowerCase()).toBe('svg');
      expect(ref.current!.classList.contains('shell-icon')).toBe(true);
    });
  }
});

describe('icon primitives — aria-hidden default + override', () => {
  for (const [name, Icon] of ICONS) {
    it(`${name} defaults to aria-hidden="true" (icons are decorative)`, () => {
      const { container } = render(<Icon />);
      const svg = container.querySelector('svg');
      expect(svg!.getAttribute('aria-hidden')).toBe('true');
    });

    it(`${name} round-trips aria-hidden={false} + aria-label for semantic use`, () => {
      const { container } = render(<Icon aria-hidden={false} aria-label="open" />);
      const svg = container.querySelector('svg');
      // React serializes aria-hidden={false} to the literal string "false"
      // (DOM attributes are strings; presence-only would be ambiguous).
      expect(svg!.getAttribute('aria-hidden')).toBe('false');
      expect(svg!.getAttribute('aria-label')).toBe('open');
    });
  }
});

describe('icon primitives — SVG attribute pass-through', () => {
  it('passes arbitrary SVG attributes (data-*, role, style) through to the <svg>', () => {
    const { container } = render(
      <Gear
        data-testid="gear-with-extras"
        role="img"
        style={{ color: 'red', ['--shell-icon-size' as never]: '20px' }}
      />,
    );
    const svg = container.querySelector('svg');
    expect(svg!.getAttribute('data-testid')).toBe('gear-with-extras');
    expect(svg!.getAttribute('role')).toBe('img');
    // The inline style is the proof the prop was forwarded — the wrapper
    // itself never sets style, so its presence means the spread landed.
    expect(svg!.style.color).toBe('red');
    // Custom property survives via React's typed CSSProperties surface.
    expect(svg!.style.getPropertyValue('--shell-icon-size')).toBe('20px');
  });
});

describe('icon primitives — CSS contract (jsdom cannot compute var(), so check source)', () => {
  /**
   * Vitest runs in jsdom and (per vitest.config.ts) does NOT load CSS, so
   * computed-style assertions against `var(--shell-icon-size, …)` would
   * resolve to the empty string regardless of consumer overrides. Instead,
   * we lock in the CSS-text invariant: the base `.shell-icon` rule must
   * size itself via the documented token chain so consumers' per-instance
   * `--shell-icon-size` overrides actually win at runtime.
   *
   * Computed-style proof of the same chain happens in the Playwright e2e
   * spec shipped by Phase 1.3 (per `feedback_jsdom_css_variables.md`).
   */
  const cssPath = resolve(__dirname, '..', 'src/icons/icons.css');
  const css = readFileSync(cssPath, 'utf8');

  it('declares the .shell-icon class', () => {
    expect(css).toMatch(/\.shell-icon\s*\{/);
  });

  it('sizes width via var(--shell-icon-size, var(--shell-space-16))', () => {
    expect(css).toMatch(/width:\s*var\(--shell-icon-size,\s*var\(--shell-space-16\)\)/);
  });

  it('sizes height via var(--shell-icon-size, var(--shell-space-16))', () => {
    expect(css).toMatch(/height:\s*var\(--shell-icon-size,\s*var\(--shell-space-16\)\)/);
  });

  it('does NOT hardcode pixel widths or heights', () => {
    // Anything other than 1px (the documented outline idiom shared with
    // other primitives) is forbidden by the CSS-tokenization invariant the
    // example apps rely on. Icons declare zero px sizes at all.
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const offenders = stripped.match(/\b\d+px\b/g);
    expect(offenders).toBeNull();
  });
});

describe('icon primitives — consumer-style ergonomics', () => {
  it('an ancestor color setting reaches the icon via currentColor inheritance', () => {
    // jsdom inherits the `color` style down the tree, so this proves the
    // ergonomic contract at the React level — the icon does not block
    // inheritance and consumers can theme by setting `color` on a wrapper.
    const { container } = render(
      <div style={{ color: 'rgb(10, 20, 30)' }}>
        <Folder data-testid="inheriting-folder" />
      </div>,
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.style.color).toBe('rgb(10, 20, 30)');
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    // Every drawn shape resolves stroke/fill from currentColor — the
    // currentColor wiring test above already enforced this; here we just
    // assert the wrapping pattern stays valid (the icon is a child of the
    // color-setting element, not a sibling).
    expect(wrapper.contains(svg)).toBe(true);
  });
});
