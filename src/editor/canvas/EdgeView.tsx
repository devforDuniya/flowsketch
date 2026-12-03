import { memo, type PointerEvent } from 'react';
import { arcLengthTable, pointAtFraction } from '../../geometry/arcLength';
import { curveToPath, edgeCurve, portPosition } from '../../geometry/bezier';
import { nodeRect } from '../../model/doc';
import type { Id } from '../../model/types';
import { useDocumentStore } from '../../store/documentStore';
import { uiStore, useUiStore } from '../../store/uiStore';
import { widgetRuntime } from '../../widgets/instance';
import { useRuntime } from '../../widgets/runtime';
import { ValueBadge } from '../../widgets/ValueBadge';
import { isDataWire } from '../../widgets/wires';
import { FLOW_COLOR } from '../../model/palette';
import {
  ARROW_MARKER_FLOW_ID,
  ARROW_MARKER_ID,
  ARROW_MARKER_SELECTED_ID,
  EDGE_COLOR,
  EDGE_SELECTED_COLOR,
} from './ArrowMarkers';

/** Width of the invisible click target, in screen pixels at any zoom. */
const HIT_WIDTH = 14;

/**
 * One edge. Subscribes to the edge and its two endpoint nodes only, so it
 * re-renders when either endpoint moves, and not when unrelated nodes do.
 */
export const EdgeView = memo(function EdgeView({ id }: { id: Id }) {
  const edge = useDocumentStore((s) => s.doc.edges[id]);
  const source = useDocumentStore((s) => (edge ? s.doc.nodes[edge.source] : undefined));
  const target = useDocumentStore((s) => (edge ? s.doc.nodes[edge.target] : undefined));
  const selected = useUiStore((s) => s.selectedEdgeIds.has(id));
  const enterDelay = useUiStore((s) => s.entering.get(id));
  // A wire between widgets shows the latest value its source emitted.
  const hasValue = useRuntime(widgetRuntime, (s) => (edge ? s.outputs.has(edge.source) : false));
  const value = useRuntime(widgetRuntime, (s) => (edge ? s.outputs.get(edge.source) : undefined));
  if (!edge || !source || !target) return null;

  const curve = edgeCurve(
    portPosition(nodeRect(source), edge.sourcePort),
    edge.sourcePort,
    portPosition(nodeRect(target), edge.targetPort),
    edge.targetPort,
  );
  const d = curveToPath(curve);
  const dataWire = isDataWire(source, target);
  const middle =
    dataWire && hasValue ? pointAtFraction(curve, arcLengthTable(curve, 24), 0.5) : null;

  const onPointerDown = (event: PointerEvent<SVGPathElement>) => {
    const ui = uiStore.getState();
    if (event.button !== 0 || ui.spaceHeld) return;
    event.stopPropagation();
    if (event.shiftKey) ui.toggleEdge(id);
    else ui.setSelection([], [id]);
  };

  return (
    <g data-edge-id={id} data-selected={selected || undefined} data-wire={dataWire || undefined}>
      <path
        d={d}
        fill="none"
        stroke={selected ? EDGE_SELECTED_COLOR : dataWire ? FLOW_COLOR : EDGE_COLOR}
        strokeWidth={selected ? 2.5 : dataWire ? 2.25 : 1.75}
        markerEnd={`url(#${selected ? ARROW_MARKER_SELECTED_ID : dataWire ? ARROW_MARKER_FLOW_ID : ARROW_MARKER_ID})`}
        pointerEvents="none"
        // Entrance: pathLength=1 lets the dash animation draw the line from 0 to 1.
        pathLength={enterDelay === undefined ? undefined : 1}
        className={enterDelay === undefined ? undefined : 'fs-edge-enter'}
        style={enterDelay === undefined ? undefined : { animationDelay: `${enterDelay}ms` }}
      />
      {dataWire && (
        // Streaming dashes on top: this wire carries data, flowing source → target.
        <path
          d={d}
          fill="none"
          stroke="white"
          strokeOpacity={0.85}
          strokeWidth={1.5}
          strokeLinecap="round"
          className="fs-live-wire"
          pointerEvents="none"
        />
      )}
      {middle && <ValueBadge x={middle.x} y={middle.y} value={value} maxLength={10} />}
      {/* Wide transparent twin of the path: makes a thin curve easy to click. */}
      <path
        d={d}
        fill="none"
        stroke="transparent"
        strokeWidth={HIT_WIDTH}
        vectorEffect="non-scaling-stroke"
        pointerEvents="stroke"
        className="cursor-pointer"
        aria-label={`Edge from ${source.label} to ${target.label}`}
        onPointerDown={onPointerDown}
      />
    </g>
  );
});
