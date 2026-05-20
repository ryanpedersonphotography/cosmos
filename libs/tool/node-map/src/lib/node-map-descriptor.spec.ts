import { describe, it, expect } from 'vitest';
import { nodeMapTool } from './node-map-descriptor';

describe('nodeMapTool descriptor', () => {
  it('has stable id and label', () => {
    expect(nodeMapTool.id).toBe('node-map');
    expect(nodeMapTool.label).toBe('Node Map');
  });

  it('has a Component function', () => {
    expect(typeof nodeMapTool.Component).toBe('function');
  });
});
