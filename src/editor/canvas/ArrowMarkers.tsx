import { EDGE_COLOR, FLOW_COLOR, SELECTION_COLOR } from '../../model/palette';

export { EDGE_COLOR };
export const EDGE_SELECTED_COLOR = SELECTION_COLOR;
export const ARROW_MARKER_ID = 'fs-arrow';
export const ARROW_MARKER_SELECTED_ID = 'fs-arrow-selected';
export const ARROW_MARKER_FLOW_ID = 'fs-arrow-flow';

/**
 * Arrowheads for edge ends. markerUnits="strokeWidth" scales the arrow with
 * the line; refX puts the tip exactly at the path's end point, so the arrow
 * touches the target port without overlapping the node.
 *
 * Separate markers because a marker can't reliably inherit the stroke colour of
 * the path using it (`context-stroke` support is still patchy).
 */
export function ArrowMarkers() {
  return (
    <defs>
      {[
        [ARROW_MARKER_ID, EDGE_COLOR],
        [ARROW_MARKER_SELECTED_ID, EDGE_SELECTED_COLOR],
        [ARROW_MARKER_FLOW_ID, FLOW_COLOR],
      ].map(([id, color]) => (
        <marker
          key={id}
          id={id}
          viewBox="0 0 10 10"
          refX={10}
          refY={5}
          markerWidth={6}
          markerHeight={6}
          markerUnits="strokeWidth"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
        </marker>
      ))}
    </defs>
  );
}
