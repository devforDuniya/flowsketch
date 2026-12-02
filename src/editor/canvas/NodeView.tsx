import { memo } from 'react';
import { NODE_TEXT_COLOR, PALETTE } from '../../model/palette';
import type { Id } from '../../model/types';
import { useDocumentStore } from '../../store/documentStore';
import { uiStore, useUiStore } from '../../store/uiStore';
import { useNodeDrag } from '../interactions/useNodeDrag';
import { NodeShape } from './NodeShape';
import { Ports } from './Ports';

export const SELECTION_COLOR = '#4f46e5';

/**
 * One node. It subscribes to its own record and to a boolean "am I
 * selected", so it re-renders only when that node changes or its selection
 * state flips. Moving node A doesn't re-render node B, because Immer keeps
 * B's object identity and the selector returns the same reference.
 */
export const NodeView = memo(function NodeView({ id }: { id: Id }) {
  const node = useDocumentStore((s) => s.doc.nodes[id]);
  const selected = useUiStore((s) => s.selectedNodeIds.has(id));
  const editing = useUiStore((s) => s.editingNodeId === id);
  const onPointerDown = useNodeDrag(id);
  if (!node) return null;

  const swatch = PALETTE[node.fill];
  return (
    <g
      transform={`translate(${node.x} ${node.y})`}
      data-node-id={id}
      data-selected={selected || undefined}
      aria-label={`Node: ${node.label}`}
      className="group cursor-move"
      onPointerDown={onPointerDown}
      onDoubleClick={(event) => {
        event.stopPropagation(); // don't create a node underneath
        uiStore.getState().startEditing(id);
      }}
    >
      <NodeShape
        shape={node.shape}
        width={node.width}
        height={node.height}
        fill={swatch.fill}
        stroke={selected ? SELECTION_COLOR : swatch.stroke}
        strokeWidth={selected ? 2.5 : 1.5}
      />
      <text
        x={node.width / 2}
        y={node.height / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={14}
        fill={NODE_TEXT_COLOR}
        pointerEvents="none"
        visibility={editing ? 'hidden' : undefined}
      >
        {node.label}
      </text>
      <Ports nodeId={id} width={node.width} height={node.height} visible={selected} />
    </g>
  );
});
