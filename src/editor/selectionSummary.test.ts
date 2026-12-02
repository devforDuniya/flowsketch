import { describe, expect, it } from 'vitest';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { existingEdgeIds, existingNodeIds, summarizeNodes } from './selectionSummary';

function node(id: string, overrides: Partial<DiagramNode> = {}): DiagramNode {
  return {
    id,
    x: 0,
    y: 0,
    width: 160,
    height: 64,
    label: id,
    shape: 'rect',
    fill: 'white',
    ...overrides,
  };
}

const doc: DiagramDoc = {
  version: 1,
  nodes: {
    a: node('a', { shape: 'ellipse', fill: 'blue' }),
    b: node('b', { shape: 'ellipse', fill: 'red', width: 192 }),
  },
  nodeOrder: ['a', 'b'],
  edges: { e: { id: 'e', source: 'a', sourcePort: 'right', target: 'b', targetPort: 'left' } },
};

describe('summarizeNodes', () => {
  it('reports shared values and the label for a single node', () => {
    expect(summarizeNodes(doc, ['a'])).toEqual({
      shape: 'ellipse',
      fill: 'blue',
      width: 160,
      height: 64,
      label: 'a',
    });
  });

  it('marks differing values as mixed and omits the label for several nodes', () => {
    expect(summarizeNodes(doc, ['a', 'b'])).toEqual({
      shape: 'ellipse',
      fill: 'mixed',
      width: 'mixed',
      height: 64,
      label: null,
    });
  });

  it('reports nothing for an empty selection', () => {
    expect(summarizeNodes(doc, [])).toEqual({
      shape: null,
      fill: null,
      width: null,
      height: null,
      label: null,
    });
  });

  it('contains only primitives, so a shallow comparison can detect real changes', () => {
    for (const value of Object.values(summarizeNodes(doc, ['a', 'b']))) {
      expect(value === null || typeof value !== 'object').toBe(true);
    }
  });
});

describe('existing ids', () => {
  it('drops selected ids that no longer exist and orders nodes by paint order', () => {
    expect(existingNodeIds(doc, new Set(['b', 'gone', 'a']))).toEqual(['a', 'b']);
    expect(existingEdgeIds(doc, new Set(['gone', 'e']))).toEqual(['e']);
  });
});
