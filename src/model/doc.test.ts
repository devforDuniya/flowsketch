import { describe, expect, it } from 'vitest';
import {
  createEmptyDoc,
  docContentBounds,
  edgeGeometry,
  edgesTouching,
  hasEdgeBetween,
} from './doc';
import type { DiagramDoc, DiagramNode } from './types';

function node(id: string, x: number, y: number): DiagramNode {
  return { id, x, y, width: 100, height: 50, label: id, shape: 'rect', fill: 'white' };
}

function docWith(nodes: DiagramNode[], edges: DiagramDoc['edges'] = {}): DiagramDoc {
  return {
    ...createEmptyDoc(),
    nodes: Object.fromEntries(nodes.map((n) => [n.id, n])),
    nodeOrder: nodes.map((n) => n.id),
    edges,
  };
}

describe('document helpers', () => {
  it('creates an empty, versioned document', () => {
    expect(createEmptyDoc()).toEqual({ version: 1, nodes: {}, nodeOrder: [], edges: {} });
  });

  it('treats same-direction edges between the same nodes as duplicates, but not reversed ones', () => {
    const doc = docWith([node('a', 0, 0), node('b', 200, 0)], {
      e1: { id: 'e1', source: 'a', sourcePort: 'right', target: 'b', targetPort: 'left' },
    });
    expect(hasEdgeBetween(doc, 'a', 'b')).toBe(true);
    expect(hasEdgeBetween(doc, 'b', 'a')).toBe(false);
  });

  it('finds edges touching any of the given nodes', () => {
    const doc = docWith([node('a', 0, 0), node('b', 200, 0), node('c', 400, 0)], {
      ab: { id: 'ab', source: 'a', sourcePort: 'right', target: 'b', targetPort: 'left' },
      bc: { id: 'bc', source: 'b', sourcePort: 'right', target: 'c', targetPort: 'left' },
    });
    expect(edgesTouching(doc, new Set(['a']))).toEqual(['ab']);
    expect(edgesTouching(doc, new Set(['b']))).toEqual(['ab', 'bc']);
  });

  it('returns no geometry for an edge whose node is missing', () => {
    expect(
      edgeGeometry({}, { id: 'e', source: 'x', sourcePort: 'top', target: 'y', targetPort: 'top' }),
    ).toBeNull();
  });
});

describe('docContentBounds', () => {
  it('is null for an empty diagram', () => {
    expect(docContentBounds(createEmptyDoc())).toBeNull();
  });

  it('wraps all nodes', () => {
    expect(docContentBounds(docWith([node('a', 0, 0), node('b', 300, 200)]))).toEqual({
      x: 0,
      y: 0,
      width: 400,
      height: 250,
    });
  });

  it('includes edge curves that bulge outside the nodes', () => {
    // Two nodes side by side, joined top-to-top: the curve arcs above both.
    const doc = docWith([node('a', 0, 100), node('b', 300, 100)], {
      e: { id: 'e', source: 'a', sourcePort: 'top', target: 'b', targetPort: 'top' },
    });
    const bounds = docContentBounds(doc);
    expect(bounds).not.toBeNull();
    expect(bounds?.y).toBeLessThan(100);
  });
});
