import { defineTool } from '@cosmos/shell-system';
import { NodeMapComponent } from './node-map-component';
import type { NodeMapParams } from './types';

export const nodeMapTool = defineTool<NodeMapParams>({
  id: 'node-map',
  label: 'Node Map',
  description: 'A React Flow canvas for creating and connecting nodes.',
  Component: NodeMapComponent,
});
