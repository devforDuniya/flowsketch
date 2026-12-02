import { describe, expect, it } from 'vitest';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { countCrossings, layeredLayout } from './layered';

function node(id: string, x = 0, y = 0): DiagramNode {
  return { id, x, y, width: 160, height: 64, label: id, shape: 'rect', fill: 'white' };
}

function graph(
  ids: string[],
  pairs: [string, string][],
  at: Record<string, [number, number]> = {},
): DiagramDoc {
  return {
    version: 1,
    nodes: Object.fromEntries(ids.map((id) => [id, node(id, ...(at[id] ?? [0, 0]))])),
    nodeOrder: ids,
    edges: Object.fromEntries(
      pairs.map(([s, t], i) => [
        `e${i}`,
        { id: `e${i}`, source: s, sourcePort: 'top', target: t, targetPort: 'top' },
      ]),
    ),
  };
}

describe('layeredLayout', () => {
  it('puts a chain into consecutive layers, left to right', () => {
    const { layers, positions } = layeredLayout(
      graph(
        ['a', 'b', 'c'],
        [
          ['a', 'b'],
          ['b', 'c'],
        ],
      ),
    );
    expect(layers).toEqual([['a'], ['b'], ['c']]);
    const x = (id: string) => positions.get(id)?.x ?? NaN;
    expect(x('a')).toBeLessThan(x('b'));
    expect(x('b')).toBeLessThan(x('c'));
  });

  it('places a node one layer after its deepest predecessor (longest path)', () => {
    // a→b→c and a→c: c must come after b, not next to it.
    const { layers } = layeredLayout(
      graph(
        ['a', 'b', 'c'],
        [
          ['a', 'b'],
          ['b', 'c'],
          ['a', 'c'],
        ],
      ),
    );
    expect(layers).toEqual([['a'], ['b'], ['c']]);
  });

  it('separates layers and nodes by the configured gaps without overlap', () => {
    const { positions } = layeredLayout(
      graph(
        ['a', 'b', 'c'],
        [
          ['a', 'b'],
          ['a', 'c'],
        ],
      ),
      {
        layerGap: 100,
        nodeGap: 20,
      },
    );
    const b = positions.get('b');
    const c = positions.get('c');
    expect((b?.x ?? 0) - (positions.get('a')?.x ?? 0)).toBe(160 + 100);
    expect(Math.abs((c?.y ?? 0) - (b?.y ?? 0))).toBe(64 + 20);
  });

  it('lays out top-to-bottom when asked', () => {
    const { positions, ports } = layeredLayout(graph(['a', 'b'], [['a', 'b']]), {
      direction: 'TB',
    });
    expect((positions.get('b')?.y ?? 0) - (positions.get('a')?.y ?? 0)).toBeGreaterThan(0);
    expect(positions.get('a')?.x).toBe(positions.get('b')?.x);
    expect(ports.get('e0')).toEqual({ sourcePort: 'bottom', targetPort: 'top' });
  });

  it('handles cycles without looping forever, routing the back edge around the side', () => {
    const { layers, ports } = layeredLayout(
      graph(
        ['a', 'b', 'c'],
        [
          ['a', 'b'],
          ['b', 'c'],
          ['c', 'a'],
        ],
      ),
    );
    expect(layers.flat().sort()).toEqual(['a', 'b', 'c']);
    expect(ports.get('e0')).toEqual({ sourcePort: 'right', targetPort: 'left' });
    expect(ports.get('e2')).toEqual({ sourcePort: 'bottom', targetPort: 'bottom' });
  });

  it('puts the node that loops back below its sibling, so the loop does not cut through it', () => {
    // review → retry → review (a loop) and review → done, where retry is listed first.
    const { layers, ports } = layeredLayout(
      graph(
        ['review', 'retry', 'done'],
        [
          ['review', 'retry'],
          ['retry', 'review'],
          ['review', 'done'],
        ],
      ),
    );
    expect(layers[1]).toEqual(['done', 'retry']);
    expect(ports.get('e1')).toEqual({ sourcePort: 'bottom', targetPort: 'bottom' });
  });

  it('reduces edge crossings with barycenter ordering', () => {
    // a→d and b→c cross if layer 1 stays in input order [c, d].
    const doc = graph(
      ['a', 'b', 'c', 'd'],
      [
        ['a', 'd'],
        ['b', 'c'],
      ],
    );
    const edges = [
      { from: 'a', to: 'd' },
      { from: 'b', to: 'c' },
    ];
    expect(
      countCrossings(
        [
          ['a', 'b'],
          ['c', 'd'],
        ],
        edges,
      ),
    ).toBe(1);
    const { layers } = layeredLayout(doc);
    expect(countCrossings(layers, edges)).toBe(0);
  });

  it('keeps the diagram anchored at its previous top-left corner', () => {
    const doc = graph(['a', 'b'], [['a', 'b']], { a: [500, 300], b: [900, 700] });
    const { positions } = layeredLayout(doc);
    const xs = [...positions.values()].map((p) => p.x);
    const ys = [...positions.values()].map((p) => p.y);
    expect(Math.min(...xs)).toBe(500);
    expect(Math.min(...ys)).toBe(300);
  });

  it('lays out disconnected nodes and an empty diagram', () => {
    expect(layeredLayout(graph(['a', 'b'], [])).layers).toEqual([['a', 'b']]);
    expect(layeredLayout(graph([], [])).positions.size).toBe(0);
  });

  it('handles 300 nodes quickly', () => {
    const ids = Array.from({ length: 300 }, (_, i) => `n${i}`);
    const pairs: [string, string][] = ids
      .slice(1)
      .map((id, i) => [ids[Math.floor(i / 3)] ?? 'n0', id]);
    const start = performance.now();
    const { positions } = layeredLayout(graph(ids, pairs));
    expect(positions.size).toBe(300);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
