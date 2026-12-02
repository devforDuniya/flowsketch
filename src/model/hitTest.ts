import { PORT_SIDES, portPosition, type PortSide } from '../geometry/bezier';
import { rectsIntersect } from '../geometry/bounds';
import type { Point, Rect } from '../geometry/types';
import { nodeRect } from './doc';
import type { DiagramDoc, Id } from './types';

export interface PortRef {
  nodeId: Id;
  port: PortSide;
}

/**
 * The port nearest to `point` within `radius` (world units), or null.
 *
 * Hit testing is done geometrically on the document rather than with
 * document.elementFromPoint: it works the same in tests and browsers, isn't
 * affected by whatever is drawn on top, and is O(nodes × 4), which is cheap
 * enough to run on every pointermove for hundreds of nodes.
 */
export function findPortNear(
  doc: DiagramDoc,
  point: Point,
  radius: number,
  excludeNodeId?: Id,
): PortRef | null {
  let best: PortRef | null = null;
  let bestDistance = radius;
  for (const nodeId of doc.nodeOrder) {
    if (nodeId === excludeNodeId) continue;
    const node = doc.nodes[nodeId];
    if (!node) continue;
    const rect = nodeRect(node);
    for (const port of PORT_SIDES) {
      const p = portPosition(rect, port);
      const distance = Math.hypot(p.x - point.x, p.y - point.y);
      // <= so that among equally close ports, later (topmost) nodes win.
      if (distance <= bestDistance) {
        best = { nodeId, port };
        bestDistance = distance;
      }
    }
  }
  return best;
}

/** Ids of nodes whose bounds overlap `rect`, in paint order. */
export function nodesIntersecting(doc: DiagramDoc, rect: Rect): Id[] {
  return doc.nodeOrder.filter((id) => {
    const node = doc.nodes[id];
    return node !== undefined && rectsIntersect(nodeRect(node), rect);
  });
}
