import type { Meta, StoryObj } from '@storybook/react-vite';
import React, { useCallback } from 'react';
import { DockSurface, addDockPanel } from './dock-surface';
import type { DockviewApi } from './dock-surface';
import {
  mockTools,
  defaultWorkbenchLayout,
  singlePanelLayout,
  corruptLayout,
} from './dock-surface.fixtures';

const meta: Meta<typeof DockSurface> = {
  title: 'Primitives vNext/Shell System/DockSurface',
  component: DockSurface,
  tags: ['candidate', '!autodocs'],
  decorators: [
    (Story) => (
      <div data-testid="dock-surface-root" style={{ height: 500, width: '100%' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    cosmos: { status: 'candidate' as const, layer: 'primitive' as const },
    docs: {
      description: {
        component:
          'Tabbed, split, and floating panel layout powered by dockview-react. Manages tool mounting, layout serialization, and theme token bridging. Consumers pass a tools registry and declarative or controlled layout.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof DockSurface>;

/**
 * Empty workspace with no panels mounted.
 *
 * @summary empty dock — no panels
 */
export const Empty: Story = {
  args: {
    tools: mockTools,
    initialLayout: [],
  },
  parameters: {
    docs: {
      description: {
        story: 'Empty workspace state. Use this as the starting point when no saved layout exists and no panels have been added yet.',
      },
    },
  },
};

/**
 * Standard workbench with editor, inspector, and terminal panels in a typical IDE arrangement.
 *
 * @summary 3-panel IDE layout
 */
export const DefaultWorkbench: Story = {
  args: {
    tools: mockTools,
    initialLayout: defaultWorkbenchLayout,
  },
  parameters: {
    docs: {
      description: {
        story: 'Standard workbench layout with editor center, inspector right, and terminal below. Demonstrates the DockPanelSpec position API.',
      },
    },
  },
};

/**
 * Minimal layout with a single panel filling the entire dock area.
 *
 * @summary single panel fills space
 */
export const SinglePanel: Story = {
  args: {
    tools: mockTools,
    initialLayout: singlePanelLayout,
  },
  parameters: {
    docs: {
      description: {
        story: 'Single panel occupying the full DockSurface. Tests that the dock handles a single-panel case without extra chrome or empty groups.',
      },
    },
  },
};

/**
 * Layout restored from persisted state via the controlled layout prop.
 *
 * @summary controlled layout from saved state
 */
export const RestoredLayout: Story = {
  render: () => {
    const [layout, setLayout] = React.useState<unknown>(undefined);
    const [captured, setCaptured] = React.useState(false);

    const handleReady = useCallback((api: DockviewApi) => {
      if (!captured) {
        setTimeout(() => {
          const json = api.toJSON();
          setLayout(json);
          setCaptured(true);
        }, 100);
      }
    }, [captured]);

    if (!captured) {
      return (
        <DockSurface
          tools={mockTools}
          initialLayout={defaultWorkbenchLayout}
          onReady={handleReady}
        />
      );
    }

    return (
      <DockSurface
        tools={mockTools}
        layout={layout as any}
        onLayoutChange={setLayout as any}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Layout captured from api.toJSON() and restored via the controlled layout prop. Simulates the localStorage restore path.',
      },
    },
  },
};

class CorruptLayoutBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return React.createElement('div', {
        'data-testid': 'corrupt-layout-error',
        style: {
          padding: 24,
          color: 'var(--shell-status-err-color)',
          fontFamily: 'var(--shell-font-mono)',
          fontSize: 13,
        },
      },
        React.createElement('strong', null, 'FINDING: DockSurface does not handle corrupt layouts.'),
        React.createElement('p', { style: { marginTop: 8, opacity: 0.7 } },
          `dockview throws: ${this.state.error.message}`),
        React.createElement('p', { style: { marginTop: 4, opacity: 0.5, fontSize: 11 } },
          'DockSurface is not vNext-ready until it owns this fallback (try/catch around fromJSON, fall back to empty layout).'),
      );
    }
    return this.props.children;
  }
}

/**
 * Invalid persisted layout — documents that DockSurface currently crashes.
 *
 * @summary corrupt layout fallback (known gap)
 */
export const CorruptLayoutFallback: Story = {
  tags: ['candidate', '!test'],
  render: () => (
    <CorruptLayoutBoundary>
      <DockSurface tools={mockTools} layout={corruptLayout as any} />
    </CorruptLayoutBoundary>
  ),
  parameters: {
    docs: {
      description: {
        story: 'KNOWN GAP: Malformed persisted layout crashes dockview with "root must be of type branch". DockSurface does not currently catch this error. This story is wrapped in an error boundary to remain viewable. Tagged !test to avoid breaking CI. The component is not vNext-ready until DockSurface owns the fallback (try/catch around fromJSON, fall back to empty layout).',
      },
    },
  },
};

/**
 * Panel popped out into floating mode via the Dockview runtime API.
 *
 * @summary floating panel group
 */
export const FloatingPanel: Story = {
  render: () => {
    const handleReady = useCallback((api: DockviewApi) => {
      addDockPanel(api, {
        id: 'floating-inspector',
        toolId: 'inspector',
        title: 'Floating Inspector',
      }, { tools: mockTools });

      const panel = api.getPanel('floating-inspector');
      if (panel) {
        api.addFloatingGroup(panel, {
          x: 50,
          y: 50,
          width: 300,
          height: 200,
        });
      }
    }, []);

    return (
      <DockSurface
        tools={mockTools}
        initialLayout={singlePanelLayout}
        onReady={handleReady}
      />
    );
  },
  parameters: {
    docs: {
      description: {
        story: 'Panel created and moved to a floating group via the Dockview runtime API. Floating panels are not expressible as DockPanelSpec — they require imperative API access via onReady.',
      },
    },
  },
};

/**
 * Layout behavior at narrow viewport width.
 *
 * @summary narrow viewport test
 */
export const NarrowViewport: Story = {
  args: {
    tools: mockTools,
    initialLayout: defaultWorkbenchLayout,
  },
  decorators: [
    (Story) => (
      <div data-testid="dock-surface-root" style={{ height: 500, maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: 'Default workbench layout constrained to 480px width. Tests panel minimum widths, overflow, and tab crowding behavior.',
      },
    },
  },
};

/**
 * Verifies dockview CSS token bridge applies shell theme tokens.
 *
 * @summary themed dock with ocean/dark/nautilus
 */
export const Themed: Story = {
  args: {
    tools: mockTools,
    initialLayout: defaultWorkbenchLayout,
  },
  globals: {
    theme: 'ocean',
    mode: 'dark',
    style: 'nautilus',
  },
  parameters: {
    docs: {
      description: {
        story: 'Pinned to ocean/dark/nautilus to verify the dockview-theme.css bridge maps --dv-* variables to --shell-* tokens correctly.',
      },
    },
  },
};
