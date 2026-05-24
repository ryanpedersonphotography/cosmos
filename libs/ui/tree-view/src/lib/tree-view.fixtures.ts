import type { TreeNode } from '@cosmos/tree-view';

export const fileTreeNodes: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [
          { id: 'button', label: 'Button.tsx' },
          { id: 'input', label: 'Input.tsx' },
          { id: 'modal', label: 'Modal.tsx' },
        ],
      },
      {
        id: 'hooks',
        label: 'hooks',
        children: [
          { id: 'use-state', label: 'useState.ts' },
          { id: 'use-effect', label: 'useEffect.ts' },
        ],
      },
      { id: 'index', label: 'index.ts' },
      { id: 'app', label: 'App.tsx' },
    ],
  },
  {
    id: 'docs',
    label: 'docs',
    children: [
      { id: 'readme', label: 'README.md' },
      { id: 'changelog', label: 'CHANGELOG.md' },
    ],
  },
  { id: 'package-json', label: 'package.json' },
  { id: 'tsconfig', label: 'tsconfig.json' },
];

export const deepNestedNodes: TreeNode[] = [
  {
    id: 'world',
    label: 'world',
    children: [
      {
        id: 'continents',
        label: 'continents',
        children: [
          {
            id: 'arethia',
            label: 'Arethia',
            children: [
              { id: 'capital', label: 'Thalvorn (Capital)' },
              { id: 'outpost', label: 'Thornwall Outpost' },
            ],
          },
          { id: 'velmorath', label: 'Velmorath' },
        ],
      },
      {
        id: 'characters',
        label: 'characters',
        children: [
          { id: 'vasquez', label: 'Dr. Vasquez' },
          { id: 'kael', label: 'Kael the Wanderer' },
        ],
      },
    ],
  },
];

export const emptyNodes: TreeNode[] = [];
