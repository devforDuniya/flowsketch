import { describe, expect, it } from 'vitest';
import { createEmptyDoc } from './doc';
import { findPortNear, nodesIntersecting } from './hitTest';
import type { DiagramDoc, DiagramNode } from './types';

function node(id: string, x: number, y: number): DiagramNode {
  return { id, x, y, width: 100, height: 40, label: id, shape: 'rect', fill: 'white' };
}

function docOf(...nodes: DiagramNode[]): DiagramDoc {
  return {
    ...createEmptyDoc(),
    nodes: Object.fromEntries(nodes.map((n) => [n.id, n])),
    nodeOrder: nodes.map((n) => n.id),
  };
}

describe('findPortNear', () => {
  const doc = docOf(node('a', 0, 0), node('b', 300, 0));

  it('finds the port within the radius', () => {
    // a's right port is at (100, 20)
    expect(findPortNear(doc, { x: 105, y: 18 }, 10)).toEqual({ nodeId: 'a', port: 'right' });
  });

  it('returns null when no port is close enough', () => {
    expect(findPortNear(doc, { x: 200, y: 200 }, 10)).toBeNull();
  });

  it('picks the nearest port when several are in range', () => {
    // b's left port is at (300, 20); a's right is at (100, 20).
    expect(findPortNear(doc, { x: 295, y: 20 }, 300)).toEqual({ nodeId: 'b', port: 'left' });
  });

  it('can skip a node, so a connection never targets its own source', () => {
    expect(findPortNear(doc, { x: 100, y: 20 }, 10, 'a')).toBeNull();
  });

  it('prefers the topmost node when ports overlap exactly', () => {
    const stacked = docOf(node('under', 0, 0), node('over', 0, 0));
    expect(findPortNear(stacked, { x: 50, y: 0 }, 5)?.nodeId).toBe('over');
  });
});

describe('nodesIntersecting', () => {
  const doc = docOf(node('a', 0, 0), node('b', 300, 0), node('c', 0, 300));

  it('returns nodes that overlap the rectangle, even partially', () => {
    expect(nodesIntersecting(doc, { x: 90, y: -10, width: 220, height: 20 })).toEqual(['a', 'b']);
  });

  it('returns nothing for an empty area', () => {
    expect(nodesIntersecting(doc, { x: 150, y: 150, width: 50, height: 50 })).toEqual([]);
  });
});
