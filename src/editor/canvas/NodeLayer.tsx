import { memo } from 'react';
import { useDocumentStore } from '../../store/documentStore';
import { NodeView } from './NodeView';

/**
 * Subscribes only to nodeOrder. That array keeps its identity while nodes
 * move, so a drag doesn't re-render this list; only the moved NodeViews update.
 * memo() with no props means viewport changes in the parent skip it entirely.
 */
export const NodeLayer = memo(function NodeLayer() {
  const nodeOrder = useDocumentStore((s) => s.doc.nodeOrder);
  return (
    <g>
      {nodeOrder.map((id) => (
        <NodeView key={id} id={id} />
      ))}
    </g>
  );
});
