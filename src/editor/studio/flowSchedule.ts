import { arcLengthTable } from '../../geometry/arcLength';
import { edgeGeometry } from '../../model/doc';
import type { DiagramDoc, Id } from '../../model/types';

/** Time a node "holds" the flow before passing it on. */
export const NODE_DWELL_MS = 320;
/** Particle speed along edges, in world px per ms. */
export const FLOW_SPEED = 0.55;
/** Short edges still take long enough to see. */
export const MIN_EDGE_MS = 280;

export interface EdgeRun {
  edgeId: Id;
  start: number;
  duration: number;
}

export interface FlowSchedule {
  /** Nodes the flow starts from. */
  starts: Id[];
  /** When the flow reaches each node (ms from start). Unreachable nodes are absent. */
  reachedAt: Map<Id, number>;
  /** One particle run per edge leaving a reached node. */
  runs: EdgeRun[];
  /** Total length of the animation in ms. */
  duration: number;
}

/**
 * Times a "flow" through the diagram: where it starts, when each node is
 * reached, and when a particle travels each edge.
 *
 * Starts from the given nodes (e.g. the selection) or, by default, every
 * node with no incoming edges; a diagram that is one big cycle starts at its
 * first node. Arrival times are shortest-path (Dijkstra) over edge durations
 * proportional to each curve's real length, so parallel branches move at the
 * same visual speed. Each node is reached once; edges into already-reached
 * nodes still show a particle but don't propagate, so cycles terminate.
 */
export function computeFlowSchedule(doc: DiagramDoc, startIds: readonly Id[] = []): FlowSchedule {
  const ids = doc.nodeOrder.filter((id) => id in doc.nodes);
  const edges = Object.values(doc.edges).filter(
    (e) => e.source in doc.nodes && e.target in doc.nodes,
  );

  const outgoing = new Map<Id, { edgeId: Id; target: Id; duration: number }[]>(
    ids.map((id) => [id, []]),
  );
  const hasIncoming = new Set<Id>();
  for (const edge of edges) {
    const curve = edgeGeometry(doc.nodes, edge);
    const length = curve ? arcLengthTable(curve, 24).total : 0;
    outgoing.get(edge.source)?.push({
      edgeId: edge.id,
      target: edge.target,
      duration: Math.max(MIN_EDGE_MS, length / FLOW_SPEED),
    });
    hasIncoming.add(edge.target);
  }

  const requested = startIds.filter((id) => id in doc.nodes);
  const roots = ids.filter((id) => !hasIncoming.has(id));
  const starts = requested.length > 0 ? requested : roots.length > 0 ? roots : ids.slice(0, 1);

  // Dijkstra with a linear scan for the minimum: O(V²), trivially fast for
  // diagram sizes and simpler to read than a heap.
  const tentative = new Map<Id, number>(starts.map((id) => [id, 0]));
  const reachedAt = new Map<Id, number>();
  const runs: EdgeRun[] = [];
  while (tentative.size > 0) {
    let next: Id | undefined;
    let best = Infinity;
    for (const [id, time] of tentative) {
      if (time < best) {
        best = time;
        next = id;
      }
    }
    if (next === undefined) break;
    tentative.delete(next);
    reachedAt.set(next, best);
    const leave = best + NODE_DWELL_MS;
    for (const { edgeId, target, duration } of outgoing.get(next) ?? []) {
      runs.push({ edgeId, start: leave, duration });
      if (reachedAt.has(target)) continue;
      const arrival = leave + duration;
      if (arrival < (tentative.get(target) ?? Infinity)) tentative.set(target, arrival);
    }
  }

  const duration = Math.max(
    0,
    ...[...reachedAt.values()].map((t) => t + NODE_DWELL_MS),
    ...runs.map((run) => run.start + run.duration),
  );
  return { starts, reachedAt, runs, duration };
}
