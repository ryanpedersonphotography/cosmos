import { createContext, useContext } from 'react';

export interface NodeMapDispatch {
  updateNodeData: (nodeId: string, patch: Record<string, unknown>) => void;
}

export const NodeMapDispatchContext = createContext<NodeMapDispatch | null>(null);

export function useNodeMapDispatch(): NodeMapDispatch {
  const ctx = useContext(NodeMapDispatchContext);
  if (!ctx) throw new Error('useNodeMapDispatch must be used inside NodeMapDispatchContext');
  return ctx;
}
