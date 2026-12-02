import { describe, expect, it } from 'vitest';
import type { DiagramDoc, DiagramNode } from '../../model/types';
import { computeFlowSchedule, MIN_EDGE_MS, NODE_DWELL_MS } from './flowSchedule';
import { playbackStarts } from './playbackStore';

function node(id: string, x: number, y = 0): DiagramNode {
  return { id, x, y, width: 100, height: 40, label: id, shape: 'rect', fill: 'white' };
}

function doc(nodes: DiagramNode[], pairs: [string, string][]): DiagramDoc {
  return {
    version: 1,
    nodes: Object.fromEntries(nodes.map((n) => [n.id, n])),
    nodeOrder: nodes.map((n) => n.id),
    edges: Object.fromEntries(
      pairs.map(([s, t], i) => [
        `e${i}`,
        { id: `e${i}`, source: s, sourcePort: 'right', target: t, targetPort: 'left' },
      ]),
    ),
  };
}

describe('computeFlowSchedule', () => {
  it('starts at nodes with no incoming edges and reaches nodes in order', () => {
    const schedule = computeFlowSchedule(
      doc(
        [node('a', 0), node('b', 300), node('c', 600)],
        [
          ['a', 'b'],
          ['b', 'c'],
        ],
      ),
    );
    expect(schedule.starts).toEqual(['a']);
    const at = (id: string) => schedule.reachedAt.get(id) ?? NaN;
    expect(at('a')).toBe(0);
    expect(at('b')).toBeGreaterThan(NODE_DWELL_MS);
    expect(at('c')).toBeGreaterThan(at('b'));
    expect(schedule.duration).toBeGreaterThanOrEqual(at('c') + NODE_DWELL_MS);
  });

  it('gives longer edges proportionally longer travel times', () => {
    const schedule = computeFlowSchedule(
      doc(
        [node('a', 0), node('near', 400, 0), node('far', 1400, 0)],
        [
          ['a', 'near'],
          ['a', 'far'],
        ],
      ),
    );
    const run = (id: string) => schedule.runs.find((r) => r.edgeId === id)?.duration ?? 0;
    expect(run('e1')).toBeGreaterThan(run('e0'));
  });

  it('never makes an edge shorter than the minimum visible duration', () => {
    const schedule = computeFlowSchedule(doc([node('a', 0), node('b', 105)], [['a', 'b']]));
    expect(schedule.runs[0]?.duration).toBe(MIN_EDGE_MS);
  });

  it('terminates on cycles, reaching each node once', () => {
    const schedule = computeFlowSchedule(
      doc(
        [node('a', 0), node('b', 300), node('c', 600)],
        [
          ['a', 'b'],
          ['b', 'c'],
          ['c', 'b'],
        ],
      ),
    );
    expect([...schedule.reachedAt.keys()].sort()).toEqual(['a', 'b', 'c']);
    // The back edge c→b still animates once.
    expect(schedule.runs.map((r) => r.edgeId).sort()).toEqual(['e0', 'e1', 'e2']);
  });

  it('starts from the first node when every node has an incoming edge', () => {
    const schedule = computeFlowSchedule(
      doc(
        [node('a', 0), node('b', 300)],
        [
          ['a', 'b'],
          ['b', 'a'],
        ],
      ),
    );
    expect(schedule.starts).toEqual(['a']);
  });

  it('starts from the requested nodes instead (play from selection)', () => {
    const schedule = computeFlowSchedule(
      doc(
        [node('a', 0), node('b', 300), node('c', 600)],
        [
          ['a', 'b'],
          ['b', 'c'],
        ],
      ),
      ['b'],
    );
    expect(schedule.starts).toEqual(['b']);
    expect(schedule.reachedAt.has('a')).toBe(false);
  });

  it('takes the earliest arrival when branches merge', () => {
    // a→c directly (short) and a→b→c (long): c is reached via the direct edge.
    const schedule = computeFlowSchedule(
      doc(
        [node('a', 0), node('b', 300, 600), node('c', 300)],
        [
          ['a', 'c'],
          ['a', 'b'],
          ['b', 'c'],
        ],
      ),
    );
    const direct = schedule.runs.find((r) => r.edgeId === 'e0');
    expect(schedule.reachedAt.get('c')).toBe((direct?.start ?? 0) + (direct?.duration ?? 0));
  });

  it('returns an empty schedule for an empty diagram', () => {
    expect(computeFlowSchedule(doc([], [])).duration).toBe(0);
  });
});

describe('playbackStarts', () => {
  it('uses the roots of the selected subgraph', () => {
    const d = doc(
      [node('a', 0), node('b', 300), node('c', 600)],
      [
        ['a', 'b'],
        ['b', 'c'],
      ],
    );
    expect(playbackStarts(d, new Set(['b']))).toEqual(['b']);
    expect(playbackStarts(d, new Set(['a', 'b', 'c']))).toEqual(['a']);
    expect(playbackStarts(d, new Set(['b', 'c']))).toEqual(['b']);
    expect(playbackStarts(d, new Set())).toEqual([]);
  });

  it('falls back to the first selected node when the selection is a cycle', () => {
    const d = doc(
      [node('a', 0), node('b', 300)],
      [
        ['a', 'b'],
        ['b', 'a'],
      ],
    );
    expect(playbackStarts(d, new Set(['a', 'b']))).toEqual(['a']);
  });
});
