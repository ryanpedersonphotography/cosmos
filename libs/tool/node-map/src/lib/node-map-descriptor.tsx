import { lazy, Suspense } from 'react';
import { defineTool } from '@cosmos/shell-system';
import type { NodeMapParams } from './types';

const LazyComponent = lazy(() =>
  import('./node-map-component').then((m) => ({ default: m.NodeMapComponent })),
);

function NodeMapLazy(props: { params?: NodeMapParams }) {
  return <Suspense fallback={null}><LazyComponent {...props} /></Suspense>;
}

export const nodeMapTool = defineTool<NodeMapParams>({
  id: 'node-map',
  label: 'Node Map',
  description: 'A React Flow canvas for creating and connecting nodes.',
  Component: NodeMapLazy,
});
