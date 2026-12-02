import { SELECTION_COLOR } from '../../model/palette';
import { memo } from 'react';
import { curveToPath, edgeCurve, portPosition } from '../../geometry/bezier';
import { nodeRect } from '../../model/doc';
import { useDocumentStore } from '../../store/documentStore';
import { useUiStore } from '../../store/uiStore';
import { ARROW_MARKER_SELECTED_ID, EDGE_SELECTED_COLOR } from './ArrowMarkers';

/**
 * Live curve from the source port to the pointer while dragging a new edge.
 * When the pointer is near a valid port it snaps there and uses that port's
 * direction, previewing exactly the edge that will be created.
 */
export const ConnectionPreview = memo(function ConnectionPreview() {
  const connection = useUiStore((s) => s.connection);
  const source = useDocumentStore((s) => (connection ? s.doc.nodes[connection.source] : undefined));
  const targetNode = useDocumentStore((s) =>
    connection?.target ? s.doc.nodes[connection.target.nodeId] : undefined,
  );
  if (!connection || !source) return null;

  const start = portPosition(nodeRect(source), connection.sourcePort);
  const snapped = connection.target && targetNode ? connection.target : null;
  const end =
    snapped && targetNode ? portPosition(nodeRect(targetNode), snapped.port) : connection.pointer;
  const d = curveToPath(edgeCurve(start, connection.sourcePort, end, snapped?.port ?? null));

  return (
    <g data-testid="connection-preview" pointerEvents="none">
      <path
        d={d}
        fill="none"
        stroke={EDGE_SELECTED_COLOR}
        strokeWidth={2}
        strokeDasharray="6 4"
        vectorEffect="non-scaling-stroke"
        markerEnd={`url(#${ARROW_MARKER_SELECTED_ID})`}
      />
      {snapped && (
        <circle
          data-testid="connection-target"
          cx={end.x}
          cy={end.y}
          r={8}
          fill={SELECTION_COLOR}
          fillOpacity={0.2}
          stroke={SELECTION_COLOR}
          strokeWidth={1.5}
        />
      )}
    </g>
  );
});
