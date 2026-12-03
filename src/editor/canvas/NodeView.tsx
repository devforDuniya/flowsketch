import { memo } from 'react';
import { NODE_TEXT_COLOR, PALETTE, SELECTION_COLOR } from '../../model/palette';
import type { Id } from '../../model/types';
import { useDocumentStore } from '../../store/documentStore';
import { uiStore, useUiStore } from '../../store/uiStore';
import { useNodeDrag } from '../interactions/useNodeDrag';
import { NodeShape } from './NodeShape';
import { WidgetCard } from '../../widgets/WidgetCard';
import { Ports } from './Ports';

/**
 * One node. It subscribes to its own record and to a boolean "am I
 * selected", so it re-renders only when that node changes or its selection
 * state flips. Moving node A doesn't re-render node B, because Immer keeps
 * B's object identity and the selector returns the same reference.
 */
function isKeyboardFocus(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    // Environments without :focus-visible support (older engines, jsdom).
    return true;
  }
}

export const NodeView = memo(function NodeView({ id }: { id: Id }) {
  const node = useDocumentStore((s) => s.doc.nodes[id]);
  const selected = useUiStore((s) => s.selectedNodeIds.has(id));
  const editing = useUiStore((s) => s.editingNodeId === id);
  const enterDelay = useUiStore((s) => s.entering.get(id));
  const onPointerDown = useNodeDrag(id);
  if (!node) return null;

  const swatch = PALETTE[node.fill];
  return (
    <g
      transform={`translate(${node.x} ${node.y})`}
      data-node-id={id}
      data-selected={selected || undefined}
      aria-label={`Node: ${node.label}`}
      // Keyboard access: every node is a Tab stop (in paint order). Arrow keys,
      // Enter, Delete etc. then act on the selection via the global shortcuts.
      role="button"
      tabIndex={0}
      className="group cursor-move outline-none"
      onPointerDown={onPointerDown}
      onFocus={(event) => {
        // Select on keyboard focus only. Pointer focus happens after pointerdown,
        // which has already set the selection (and Shift+click may have just
        // deselected this node on purpose).
        if (isKeyboardFocus(event.currentTarget) && !uiStore.getState().selectedNodeIds.has(id)) {
          uiStore.getState().selectOnly([id]);
        }
      }}
      onDoubleClick={(event) => {
        event.stopPropagation(); // don't create a node underneath
        uiStore.getState().startEditing(id);
      }}
    >
      {/* Keyboard focus ring, shown only for :focus-visible. */}
      <rect
        x={-6}
        y={-6}
        width={node.width + 12}
        height={node.height + 12}
        rx={12}
        fill="none"
        stroke={SELECTION_COLOR}
        strokeWidth={2}
        strokeDasharray="4 3"
        vectorEffect="non-scaling-stroke"
        pointerEvents="none"
        className="opacity-0 group-focus-visible:opacity-100"
      />
      {/* Inner group: entrance animation uses CSS transform, which would
          otherwise override the outer group's translate() attribute. */}
      <g
        className={enterDelay === undefined ? undefined : 'fs-node-enter'}
        style={enterDelay === undefined ? undefined : { animationDelay: `${enterDelay}ms` }}
      >
        {node.widget ? (
          <WidgetCard node={node} spec={node.widget} selected={selected} />
        ) : (
          <>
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
          </>
        )}
      </g>
      <Ports nodeId={id} width={node.width} height={node.height} visible={selected} />
    </g>
  );
});
