import { curveBounds, edgeCurve, portPosition, type CubicBezier } from '../geometry/bezier';
import { unionRects } from '../geometry/bounds';
import type { Rect, Size } from '../geometry/types';
import { DOC_VERSION, type DiagramDoc, type DiagramEdge, type DiagramNode, type Id } from './types';

export const DEFAULT_NODE_SIZE: Size = { width: 160, height: 64 };
export const DEFAULT_NODE_LABEL = 'New node';
export const DUPLICATE_OFFSET = 24;

export function createEmptyDoc(): DiagramDoc {
  return { version: DOC_VERSION, nodes: {}, nodeOrder: [], edges: {} };
}

export function nodeRect(node: DiagramNode): Rect {
  return { x: node.x, y: node.y, width: node.width, height: node.height };
}

/**
 * Two edges are duplicates when they join the same source node to the same
 * target node, whatever ports they use. A→B and B→A are different edges.
 */
export function hasEdgeBetween(doc: DiagramDoc, source: Id, target: Id): boolean {
  return Object.values(doc.edges).some((e) => e.source === source && e.target === target);
}

export function edgesTouching(doc: DiagramDoc, nodeIds: ReadonlySet<Id>): Id[] {
  return Object.values(doc.edges)
    .filter((e) => nodeIds.has(e.source) || nodeIds.has(e.target))
    .map((e) => e.id);
}

/** The curve for an edge, or null if either endpoint node is missing. */
export function edgeGeometry(
  nodes: Readonly<Record<Id, DiagramNode>>,
  edge: DiagramEdge,
): CubicBezier | null {
  const source = nodes[edge.source];
  const target = nodes[edge.target];
  if (!source || !target) return null;
  return edgeCurve(
    portPosition(nodeRect(source), edge.sourcePort),
    edge.sourcePort,
    portPosition(nodeRect(target), edge.targetPort),
    edge.targetPort,
  );
}

/** World-space bounds of everything drawn: all nodes plus any edge curve that bulges past them. */
export function docContentBounds(doc: DiagramDoc): Rect | null {
  function* rects(): Generator<Rect> {
    for (const node of Object.values(doc.nodes)) yield nodeRect(node);
    for (const edge of Object.values(doc.edges)) {
      const curve = edgeGeometry(doc.nodes, edge);
      if (curve) yield curveBounds(curve);
    }
  }
  return unionRects(rects());
}
