import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import type * as React from 'react';

import { ShellRegionToggle } from '@/disclosure';
import { Shell, type ShellRegion } from '@/shell';

/**
 * ShellRegionToggle — unit tests.
 *
 * Mounts the toggle inside a real `<Shell>` so the ambient `useShell()` calls
 * resolve through the production code path; assertions are driven by the
 * button's `aria-pressed` attribute (which mirrors `!collapsed[region]`).
 */

interface HarnessProps {
  region: ShellRegion;
  label: string;
  icon?: React.ReactNode;
  collapsedIcon?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  initialCollapsed?: boolean;
  /** Forwarded extra props to verify pass-through. */
  className?: string;
  disabled?: boolean;
}

function Harness({
  region,
  label,
  icon,
  collapsedIcon,
  onClick,
  initialCollapsed = false,
  className,
  disabled,
}: HarnessProps): React.ReactElement {
  return (
    <Shell
      defaultSizes={{ top: 32, left: 220, right: 260, bottom: 160, footer: 22 }}
      defaultCollapsed={{
        top: false,
        left: false,
        right: false,
        bottom: false,
        footer: false,
        [region]: initialCollapsed,
      }}
    >
      <ShellRegionToggle
        region={region}
        label={label}
        icon={icon}
        collapsedIcon={collapsedIcon}
        onClick={onClick}
        className={className}
        disabled={disabled}
      />
    </Shell>
  );
}

const REGIONS: ShellRegion[] = ['top', 'left', 'right', 'bottom', 'footer'];

describe('ShellRegionToggle — all 5 region keys toggle their region', () => {
  for (const region of REGIONS) {
    it(`region="${region}" flips aria-pressed on click`, () => {
      const { getByRole } = render(<Harness region={region} label={`toggle ${region}`} />);
      const button = getByRole('button', { name: `toggle ${region}` });

      // Initial state: region is visible (not collapsed) → aria-pressed=true.
      expect(button.getAttribute('aria-pressed')).toBe('true');

      act(() => {
        fireEvent.click(button);
      });
      expect(button.getAttribute('aria-pressed')).toBe('false');

      act(() => {
        fireEvent.click(button);
      });
      expect(button.getAttribute('aria-pressed')).toBe('true');
    });
  }
});

describe('ShellRegionToggle — aria-pressed reflects region visibility', () => {
  it('aria-pressed is true when region is visible (collapsed=false)', () => {
    const { getByRole } = render(<Harness region="right" label="x" initialCollapsed={false} />);
    const button = getByRole('button', { name: 'x' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('aria-pressed is false when region is collapsed', () => {
    const { getByRole } = render(<Harness region="right" label="x" initialCollapsed={true} />);
    const button = getByRole('button', { name: 'x' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('ShellRegionToggle — label forwards as aria-label', () => {
  it('renders the label prop as the button aria-label', () => {
    const { getByRole } = render(<Harness region="left" label="Toggle navigation" />);
    const button = getByRole('button', { name: 'Toggle navigation' });
    expect(button.getAttribute('aria-label')).toBe('Toggle navigation');
  });
});

describe('ShellRegionToggle — default chevron icon', () => {
  it('renders an SVG icon by default when no icon prop is supplied', () => {
    const { getByRole } = render(<Harness region="right" label="x" />);
    const button = getByRole('button', { name: 'x' });
    const svg = button.querySelector('svg');
    expect(svg).not.toBeNull();
  });

  it('default icon differs between collapsed and visible state (state-driven)', () => {
    const { container: visibleContainer } = render(
      <Harness region="right" label="x" initialCollapsed={false} />,
    );
    const { container: collapsedContainer } = render(
      <Harness region="right" label="x" initialCollapsed={true} />,
    );
    const visibleSvg = visibleContainer.querySelector('button svg');
    const collapsedSvg = collapsedContainer.querySelector('button svg');
    expect(visibleSvg).not.toBeNull();
    expect(collapsedSvg).not.toBeNull();
    // Paths differ between ChevronDown (visible) and ChevronRight (collapsed).
    const visiblePath = visibleSvg?.querySelector('path')?.getAttribute('d') ?? null;
    const collapsedPath = collapsedSvg?.querySelector('path')?.getAttribute('d') ?? null;
    expect(visiblePath).not.toBeNull();
    expect(collapsedPath).not.toBeNull();
    expect(visiblePath).not.toBe(collapsedPath);
  });
});

describe('ShellRegionToggle — icon override', () => {
  it('renders consumer-supplied icon when `icon` prop is set (no collapsedIcon)', () => {
    const { getByRole } = render(
      <Harness region="right" label="x" icon={<span data-testid="custom-icon">custom</span>} />,
    );
    const button = getByRole('button', { name: 'x' });
    expect(button.querySelector('[data-testid="custom-icon"]')).not.toBeNull();
    expect(button.querySelector('svg')).toBeNull();
  });

  it('renders state-dependent icons when both icon and collapsedIcon are supplied', () => {
    const expanded = <span data-testid="expanded-icon">v</span>;
    const collapsedNode = <span data-testid="collapsed-icon">›</span>;

    const { container: visibleContainer } = render(
      <Harness
        region="right"
        label="x"
        initialCollapsed={false}
        icon={expanded}
        collapsedIcon={collapsedNode}
      />,
    );
    const { container: collapsedContainer } = render(
      <Harness
        region="right"
        label="x"
        initialCollapsed={true}
        icon={expanded}
        collapsedIcon={collapsedNode}
      />,
    );
    expect(visibleContainer.querySelector('[data-testid="expanded-icon"]')).not.toBeNull();
    expect(visibleContainer.querySelector('[data-testid="collapsed-icon"]')).toBeNull();
    expect(collapsedContainer.querySelector('[data-testid="collapsed-icon"]')).not.toBeNull();
    expect(collapsedContainer.querySelector('[data-testid="expanded-icon"]')).toBeNull();
  });
});

describe('ShellRegionToggle — out-of-Shell error', () => {
  it('throws the useShell error when rendered without a <Shell> ancestor', () => {
    // Suppress the React error boundary console output for this single test.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => render(<ShellRegionToggle region="right" label="x" />)).toThrow(
        /useShell \/ Shell\.\* must be used inside <Shell>/,
      );
    } finally {
      spy.mockRestore();
    }
  });
});

describe('ShellRegionToggle — onClick pass-through', () => {
  it('invokes consumer onClick in addition to toggling the region', () => {
    const onClick = vi.fn();
    const { getByRole } = render(<Harness region="right" label="x" onClick={onClick} />);
    const button = getByRole('button', { name: 'x' });
    // Before: aria-pressed=true (visible).
    expect(button.getAttribute('aria-pressed')).toBe('true');

    act(() => {
      fireEvent.click(button);
    });
    expect(onClick).toHaveBeenCalledTimes(1);
    // Region also toggled.
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('ShellRegionToggle — className + disabled pass-through', () => {
  it('forwards className onto the underlying button (merged with shell-panel-action)', () => {
    const { getByRole } = render(<Harness region="right" label="x" className="my-toggle" />);
    const button = getByRole('button', { name: 'x' });
    expect(button.classList.contains('my-toggle')).toBe(true);
    expect(button.classList.contains('shell-panel-action')).toBe(true);
  });

  it('forwards disabled — disabled button does not fire onClick or toggle', () => {
    const onClick = vi.fn();
    const { getByRole } = render(<Harness region="right" label="x" disabled onClick={onClick} />);
    const button = getByRole('button', { name: 'x' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');

    act(() => {
      fireEvent.click(button);
    });
    // Browser semantics: clicks on a disabled button do not dispatch onClick.
    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });
});
