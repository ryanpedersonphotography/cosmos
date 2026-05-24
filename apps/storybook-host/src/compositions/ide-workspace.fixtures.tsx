import React from 'react';
import {
  Toolbar,
  Panel,
  ShellRegionToggle,
  CommandRegistryProvider,
  createCommandRegistry,
  createToolRegistry,
} from '@cosmos/shell-system';
import { TreeView, type TreeNode } from '@cosmos/tree-view';
import { proseEditorTool } from '@cosmos/tool-prose-editor';
import { nodeMapTool } from '@cosmos/tool-node-map';
import { commandConsoleTool } from '@cosmos/tool-command-console';

export const emptyRegistry = createCommandRegistry({ commands: [] });

export const ideToolRegistry = createToolRegistry({
  tools: [proseEditorTool, nodeMapTool, commandConsoleTool],
});

export const ideLayout = [
  { id: 'editor-1', toolId: 'prose-editor', title: 'Chapter 1' },
  {
    id: 'world-map',
    toolId: 'node-map',
    title: 'World Map',
    position: { referencePanel: 'editor-1', direction: 'within' as const },
  },
];

export const fileTreeNodes: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      { id: 'ch01', label: 'chapter-01.md' },
      { id: 'ch02', label: 'chapter-02.md' },
      { id: 'ch03', label: 'chapter-03.md' },
    ],
  },
  {
    id: 'characters',
    label: 'characters',
    children: [
      { id: 'vasquez', label: 'Dr. Vasquez.md' },
      { id: 'kael', label: 'Kael.md' },
    ],
  },
  {
    id: 'world',
    label: 'world',
    children: [
      { id: 'arethia', label: 'Arethia.md' },
      { id: 'thalvorn', label: 'Thalvorn.md' },
    ],
  },
  { id: 'readme', label: 'README.md' },
];

export function IDEToolbar() {
  return (
    <Toolbar>
      <Toolbar.Label>Cosmos IDE</Toolbar.Label>
      <Toolbar.Spacer />
      <ShellRegionToggle region="left" label="Toggle file tree" data-testid="toggle-left" />
      <ShellRegionToggle region="bottom" label="Toggle terminal" data-testid="toggle-bottom" />
      <ShellRegionToggle region="right" label="Toggle inspector" data-testid="toggle-right" />
    </Toolbar>
  );
}

export function FileTreePanel() {
  return (
    <Panel>
      <Panel.Header
        title="Explorer"
        actions={<ShellRegionToggle region="left" label="Toggle explorer" />}
      />
      <Panel.Body>
        <TreeView
          nodes={fileTreeNodes}
          defaultExpandedIds={new Set(['src'])}
          aria-label="File explorer"
        >
          {({ getRootProps, visibleNodes }) => (
            <ul
              {...getRootProps()}
              style={{ listStyle: 'none', padding: 0, margin: 0 }}
            >
              {visibleNodes.map((flat) => (
                <li
                  key={flat.node.id}
                  {...flat.getItemProps()}
                  data-testid={`file-${flat.node.id}`}
                  style={{
                    paddingLeft: flat.level * 16 + 8,
                    paddingTop: 4,
                    paddingBottom: 4,
                    cursor: 'pointer',
                    backgroundColor: flat.isSelected
                      ? 'var(--shell-accent-color, rgba(59,130,246,0.2))'
                      : 'transparent',
                    fontFamily: 'var(--shell-font-sans)',
                    fontSize: 'var(--shell-text-sm)',
                    color: 'var(--shell-fg-color)',
                  }}
                >
                  <span style={{ marginRight: 4, display: 'inline-block', width: 16, opacity: 0.5 }}>
                    {flat.isBranch ? (flat.isExpanded ? '▾' : '▸') : ' '}
                  </span>
                  {flat.node.label}
                </li>
              ))}
            </ul>
          )}
        </TreeView>
      </Panel.Body>
    </Panel>
  );
}

export function InspectorPanel() {
  return (
    <Panel tone="muted">
      <Panel.Header
        title="Inspector"
        actions={<ShellRegionToggle region="right" label="Toggle inspector" />}
      />
      <Panel.Body>
        <div style={{ padding: '8px 12px', fontSize: 'var(--shell-text-xs)', fontFamily: 'var(--shell-font-sans)', color: 'var(--shell-fg-color)', opacity: 0.7 }}>
          <div style={{ marginBottom: 8 }}>Type: Scene</div>
          <div style={{ marginBottom: 8 }}>Words: 2,847</div>
          <div style={{ marginBottom: 8 }}>Status: Draft</div>
          <div style={{ marginBottom: 8 }}>Modified: Today, 14:32</div>
          <div>Characters: Dr. Vasquez, Kael</div>
        </div>
      </Panel.Body>
    </Panel>
  );
}

export function TerminalPanel() {
  return (
    <Panel tone="muted">
      <Panel.Header
        title="Terminal"
        actions={<ShellRegionToggle region="bottom" label="Toggle terminal" />}
      />
      <Panel.Body>
        <div style={{ padding: '8px 12px', fontFamily: 'var(--shell-font-mono)', fontSize: 'var(--shell-text-sm)', color: 'var(--shell-fg-color)', opacity: 0.6 }}>
          $ compile --format epub --draft<br />
          Compiling 12 scenes... done (0.8s)<br />
          Output: build/draft-2024-01-15.epub<br />
          $ _
        </div>
      </Panel.Body>
    </Panel>
  );
}

export function IDEStatusBar() {
  return (
    <Toolbar>
      <Toolbar.Label>Ln 42, Col 18</Toolbar.Label>
      <Toolbar.Spacer />
      <Toolbar.Label>UTF-8</Toolbar.Label>
      <Toolbar.Divider />
      <Toolbar.Label>Draft</Toolbar.Label>
    </Toolbar>
  );
}
