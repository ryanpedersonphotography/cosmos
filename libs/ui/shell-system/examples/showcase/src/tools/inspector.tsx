import type { DockTool } from 'shell-system';

export interface InspectorParams {
  selectedNodeId?: string;
}

export const InspectorTool: DockTool<InspectorParams> = ({ params }) => {
  const selectedNodeId = params?.selectedNodeId ?? '(none)';
  return (
    <div className="showcase-tool">
      <h3 style={{ marginTop: 0 }}>Inspector</h3>
      <dl style={{ margin: 0 }}>
        <dt>Selected node id</dt>
        <dd style={{ margin: '0 0 0.5rem 0' }}>
          <code>{selectedNodeId}</code>
        </dd>
        <dt>Hint</dt>
        <dd style={{ margin: 0 }}>
          A real inspector would render the entity referenced by <code>params.selectedNodeId</code>.
          The seam is wired; the data is yours.
        </dd>
      </dl>
    </div>
  );
};
