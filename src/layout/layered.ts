import type { PortSide } from '../geometry/bezier';
import type { Point } from '../geometry/types';
import type { DiagramDoc, DiagramEdge, Id } from '../model/types';

export type LayoutDirection = 'LR' | 'TB';

export interface LayoutOptions {
  /** LR: layers run left→right. TB: top→bottom. */
  direction?: LayoutDirection;
  /** Space between layers (world px). */
  layerGap?: number;
  /** Space between nodes in the same layer. */
  nodeGap?: number;
  /** Barycenter down+up sweeps used to reduce edge crossings. */
  sweeps?: number;
}

export interface LayoutResult {
  /** New top-left corner for every node. */
  positions: Map<Id, Point>;
  /** Ports that make each edge flow along the layout direction. */
  ports: Map<Id, { sourcePort: PortSide; targetPort: PortSide }>;
  /** Layer index of every node (exposed for tests and debugging). */
  layers: Id[][];
}

interface DirectedEdge {
  id: Id;
  from: Id;
  to: Id;
  /** True if this edge was reversed to break a cycle. */
  reversed: boolean;
}

/**
 * Step 1: cycle removal. A depth-first search marks every edge that points
 * back to a node still on the DFS stack (a "back edge"); reversing those makes
 * the graph acyclic, so it can be layered. Iterative to avoid deep recursion.
 */
function breakCycles(ids: readonly Id[], edges: readonly DiagramEdge[]): DirectedEdge[] {
  const outgoing = new Map<Id, DiagramEdge[]>(ids.map((id) => [id, []]));
  for (const edge of edges) outgoing.get(edge.source)?.push(edge);

  const state = new Map<Id, 'visiting' | 'done'>();
  const backEdges = new Set<Id>();
  for (const root of ids) {
    if (state.has(root)) continue;
    const stack: { id: Id; next: number }[] = [{ id: root, next: 0 }];
    state.set(root, 'visiting');
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      if (!frame) break;
      const out = outgoing.get(frame.id) ?? [];
      const edge = out[frame.next];
      if (!edge) {
        state.set(frame.id, 'done');
        stack.pop();
        continue;
      }
      frame.next++;
      const targetState = state.get(edge.target);
      if (targetState === 'visiting') backEdges.add(edge.id);
      else if (targetState === undefined) {
        state.set(edge.target, 'visiting');
        stack.push({ id: edge.target, next: 0 });
      }
    }
  }
  return edges.map((edge) =>
    backEdges.has(edge.id)
      ? { id: edge.id, from: edge.target, to: edge.source, reversed: true }
      : { id: edge.id, from: edge.source, to: edge.target, reversed: false },
  );
}

/**
 * Step 2: longest-path layering. In topological order (Kahn's algorithm),
 * each node goes one layer after its deepest predecessor, so every edge
 * points to a later layer.
 */
function assignLayers(ids: readonly Id[], edges: readonly DirectedEdge[]): Map<Id, number> {
  const indegree = new Map<Id, number>(ids.map((id) => [id, 0]));
  const successors = new Map<Id, Id[]>(ids.map((id) => [id, []]));
  for (const { from, to } of edges) {
    indegree.set(to, (indegree.get(to) ?? 0) + 1);
    successors.get(from)?.push(to);
  }
  const layer = new Map<Id, number>(ids.map((id) => [id, 0]));
  const queue = ids.filter((id) => indegree.get(id) === 0);
  // The queue grows while we iterate; an array iterator also visits items
  // pushed during the loop, so this processes every node exactly once.
  for (const id of queue) {
    for (const next of successors.get(id) ?? []) {
      layer.set(next, Math.max(layer.get(next) ?? 0, (layer.get(id) ?? 0) + 1));
      const remaining = (indegree.get(next) ?? 0) - 1;
      indegree.set(next, remaining);
      if (remaining === 0) queue.push(next);
    }
  }
  return layer;
}

/** Number of edge crossings between consecutive layers (for tests and diagnostics). */
export function countCrossings(
  layers: readonly Id[][],
  edges: readonly { from: Id; to: Id }[],
): number {
  const position = new Map<Id, { layer: number; index: number }>();
  layers.forEach((ids, layer) => {
    ids.forEach((id, index) => position.set(id, { layer, index }));
  });
  let crossings = 0;
  for (let layer = 0; layer < layers.length - 1; layer++) {
    const between = edges
      .map((e) => ({ a: position.get(e.from), b: position.get(e.to) }))
      .filter(({ a, b }) => a?.layer === layer && b?.layer === layer + 1)
      .map(({ a, b }) => [a?.index ?? 0, b?.index ?? 0] as const);
    for (let i = 0; i < between.length; i++) {
      for (let j = i + 1; j < between.length; j++) {
        const [a1, b1] = between[i] ?? [0, 0];
        const [a2, b2] = between[j] ?? [0, 0];
        if ((a1 - a2) * (b1 - b2) < 0) crossings++;
      }
    }
  }
  return crossings;
}

/**
 * Step 3: crossing reduction with the barycenter heuristic. Sweeping down,
 * each node in a layer is placed at the average position of its neighbours
 * in the layer above; sweeping up, of those below. A few sweeps remove most
 * crossings in typical flowcharts. The sort is stable, so nodes with no
 * neighbours keep their relative order.
 */
function orderLayers(layers: Id[][], edges: readonly DirectedEdge[], sweeps: number): void {
  // Back edges are routed as loops around the far side of the layers (the
  // bottom in LR, the right in TB). Biasing the nodes that start such a loop
  // toward that side of their layer keeps the loop from cutting through
  // their siblings. A tiny bias only breaks ties; it never overrides a real
  // barycenter difference.
  const loopSources = new Set(edges.filter((e) => e.reversed).map((e) => e.to));
  const LOOP_BIAS = 1e-3;
  const predecessors = new Map<Id, Id[]>();
  const successors = new Map<Id, Id[]>();
  for (const { from, to } of edges) {
    predecessors.set(to, [...(predecessors.get(to) ?? []), from]);
    successors.set(from, [...(successors.get(from) ?? []), to]);
  }
  const reorder = (layer: Id[], reference: Id[], neighbours: Map<Id, Id[]>) => {
    const index = new Map(reference.map((id, i) => [id, i]));
    const key = new Map<Id, number>();
    layer.forEach((id, i) => {
      const positions = (neighbours.get(id) ?? [])
        .map((n) => index.get(n))
        .filter((p) => p !== undefined);
      const barycenter =
        positions.length > 0 ? positions.reduce((a, b) => a + b, 0) / positions.length : i;
      key.set(id, barycenter + (loopSources.has(id) ? LOOP_BIAS : 0));
    });
    layer.sort((a, b) => (key.get(a) ?? 0) - (key.get(b) ?? 0));
  };
  for (let sweep = 0; sweep < sweeps; sweep++) {
    for (let l = 1; l < layers.length; l++) {
      const layer = layers[l];
      const above = layers[l - 1];
      if (layer && above) reorder(layer, above, predecessors);
    }
    for (let l = layers.length - 2; l >= 0; l--) {
      const layer = layers[l];
      const below = layers[l + 1];
      if (layer && below) reorder(layer, below, successors);
    }
  }
}

/**
 * Sugiyama-style layered layout for flowcharts, written from scratch:
 * cycle removal → longest-path layering → barycenter crossing reduction →
 * coordinate assignment using each node's real size. The result keeps the
 * diagram's top-left corner where it was, so "Tidy up" doesn't fling the
 * drawing off-screen.
 *
 * Known simplification: long edges spanning several layers aren't routed
 * around intermediate nodes (no dummy nodes), so they can pass behind one.
 */
export function layeredLayout(doc: DiagramDoc, options: LayoutOptions = {}): LayoutResult {
  const { direction = 'LR', layerGap = 96, nodeGap = 40, sweeps = 4 } = options;
  const ids = doc.nodeOrder.filter((id) => id in doc.nodes);
  const known = new Set(ids);
  const edges = Object.values(doc.edges).filter(
    (e) => known.has(e.source) && known.has(e.target) && e.source !== e.target,
  );

  const directed = breakCycles(ids, edges);
  const layerOf = assignLayers(ids, directed);
  const layerCount = Math.max(0, ...layerOf.values()) + 1;
  const layers: Id[][] = Array.from({ length: ids.length > 0 ? layerCount : 0 }, () => []);
  for (const id of ids) layers[layerOf.get(id) ?? 0]?.push(id);
  orderLayers(layers, directed, sweeps);

  // Coordinates. "Main" axis runs across layers, "cross" axis within a layer.
  const horizontal = direction === 'LR';
  const size = (id: Id) => {
    const node = doc.nodes[id];
    const w = node?.width ?? 0;
    const h = node?.height ?? 0;
    return horizontal ? { main: w, cross: h } : { main: h, cross: w };
  };
  const positions = new Map<Id, Point>();
  let mainOffset = 0;
  for (const layer of layers) {
    const thickness = Math.max(0, ...layer.map((id) => size(id).main));
    const span = layer.reduce((sum, id) => sum + size(id).cross, 0) + nodeGap * (layer.length - 1);
    let cross = -span / 2; // centre every layer on the same axis
    for (const id of layer) {
      const { main, cross: extent } = size(id);
      const m = mainOffset + (thickness - main) / 2;
      positions.set(id, horizontal ? { x: m, y: cross } : { x: cross, y: m });
      cross += extent + nodeGap;
    }
    mainOffset += thickness + layerGap;
  }

  // Keep the drawing anchored where it was.
  if (ids.length > 0) {
    const minOf = (values: number[]) => Math.min(...values);
    const oldX = minOf(ids.map((id) => doc.nodes[id]?.x ?? 0));
    const oldY = minOf(ids.map((id) => doc.nodes[id]?.y ?? 0));
    const newX = minOf([...positions.values()].map((p) => p.x));
    const newY = minOf([...positions.values()].map((p) => p.y));
    for (const [id, p] of positions) {
      positions.set(id, { x: Math.round(p.x - newX + oldX), y: Math.round(p.y - newY + oldY) });
    }
  }

  // Forward edges flow along the direction; edges reversed to break a cycle
  // loop back around the side so they don't cut through the layers.
  const ports = new Map<Id, { sourcePort: PortSide; targetPort: PortSide }>();
  for (const edge of directed) {
    if (horizontal) {
      ports.set(
        edge.id,
        edge.reversed
          ? { sourcePort: 'bottom', targetPort: 'bottom' }
          : { sourcePort: 'right', targetPort: 'left' },
      );
    } else {
      ports.set(
        edge.id,
        edge.reversed
          ? { sourcePort: 'right', targetPort: 'right' }
          : { sourcePort: 'bottom', targetPort: 'top' },
      );
    }
  }

  return { positions, ports, layers };
}
