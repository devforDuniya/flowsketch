import { describe, expect, it } from 'vitest';
import { createEmptyDoc } from '../model/doc';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { parseDiagram, parseDiagramJson, type ParseResult } from './schema';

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

function validDoc(): DiagramDoc {
  return {
    version: 2,
    nodes: { a: node('a'), b: node('b', { x: 300 }) },
    nodeOrder: ['a', 'b'],
    edges: { e1: { id: 'e1', source: 'a', sourcePort: 'right', target: 'b', targetPort: 'left' } },
  };
}

function errorOf(result: ParseResult): string {
  if (result.ok) throw new Error('Expected parsing to fail');
  return result.error;
}

describe('parseDiagram', () => {
  it('accepts a valid diagram and returns it unchanged', () => {
    const doc = validDoc();
    expect(parseDiagram(doc)).toEqual({ ok: true, doc });
  });

  it('accepts an empty diagram', () => {
    expect(parseDiagram(createEmptyDoc()).ok).toBe(true);
  });

  it('drops unknown extra fields instead of failing', () => {
    const result = parseDiagram({ ...validDoc(), comment: 'hello' });
    expect(result.ok && 'comment' in result.doc).toBe(false);
  });

  it.each([null, 42, 'text', []])('rejects %j because it is not a diagram object', (input) => {
    expect(errorOf(parseDiagram(input))).toMatch(/diagram object/);
  });

  it('rejects data without a version field', () => {
    const withoutVersion: Record<string, unknown> = { ...validDoc() };
    delete withoutVersion.version;
    expect(errorOf(parseDiagram(withoutVersion))).toMatch(/"version" field is missing/);
  });

  it('explains when a diagram comes from a newer app version', () => {
    expect(errorOf(parseDiagram({ ...validDoc(), version: 3 }))).toMatch(
      /version 3.*only supports version 2/,
    );
  });

  it('migrates a version 1 diagram (saved before widgets existed) to the current version', () => {
    const result = parseDiagram({ ...validDoc(), version: 1 });
    expect(result.ok && result.doc.version).toBe(2);
    expect(result.ok && Object.keys(result.doc.nodes)).toEqual(['a', 'b']);
  });

  it('rejects versions that are not positive integers', () => {
    expect(errorOf(parseDiagram({ ...validDoc(), version: 1.5 }))).toMatch(
      /Unknown diagram format version/,
    );
    expect(errorOf(parseDiagram({ ...validDoc(), version: 0 }))).toMatch(
      /Unknown diagram format version/,
    );
  });

  it('accepts widget nodes with their configuration', () => {
    const doc = validDoc();
    const withWidget = {
      ...doc,
      nodes: {
        ...doc.nodes,
        a: { ...node('a'), widget: { type: 'script', code: 'return input * 2;' } },
      },
    };
    const result = parseDiagram(withWidget);
    expect(result.ok && result.doc.nodes.a?.widget).toEqual({
      type: 'script',
      code: 'return input * 2;',
    });
  });

  it('rejects an unknown widget type', () => {
    const doc = validDoc();
    const bad = {
      ...doc,
      nodes: { ...doc.nodes, a: { ...node('a'), widget: { type: 'teleporter' } } },
    };
    expect(errorOf(parseDiagram(bad))).toMatch(/nodes\.a\.widget\.type/);
  });

  it('rejects oversized widget code', () => {
    const doc = validDoc();
    const bad = {
      ...doc,
      nodes: {
        ...doc.nodes,
        a: { ...node('a'), widget: { type: 'script', code: 'x'.repeat(20_001) } },
      },
    };
    expect(errorOf(parseDiagram(bad))).toMatch(/nodes\.a\.widget\.code/);
  });

  it('names the field that has the wrong type', () => {
    const doc = validDoc();
    const bad = { ...doc, nodes: { ...doc.nodes, a: { ...node('a'), x: 'left' } } };
    expect(errorOf(parseDiagram(bad))).toMatch(/nodes\.a\.x/);
  });

  it('rejects an unknown shape', () => {
    const doc = validDoc();
    const bad = { ...doc, nodes: { ...doc.nodes, a: { ...node('a'), shape: 'star' } } };
    expect(errorOf(parseDiagram(bad))).toMatch(/nodes\.a\.shape/);
  });

  it('rejects a node whose id differs from its key', () => {
    const doc = validDoc();
    const bad = { ...doc, nodes: { ...doc.nodes, a: node('zzz') } };
    expect(errorOf(parseDiagram(bad))).toMatch(/nodes\.a\.id: must equal its key/);
  });

  it('rejects a nodeOrder that is missing a node', () => {
    expect(errorOf(parseDiagram({ ...validDoc(), nodeOrder: ['a'] }))).toMatch(
      /is missing node "b"/,
    );
  });

  it('rejects a nodeOrder that lists a node twice', () => {
    expect(errorOf(parseDiagram({ ...validDoc(), nodeOrder: ['a', 'b', 'a'] }))).toMatch(/twice/);
  });

  it('rejects an edge that points at a missing node', () => {
    const doc = validDoc();
    const bad = { ...doc, edges: { e1: { ...doc.edges.e1, target: 'ghost' } } };
    expect(errorOf(parseDiagram(bad))).toMatch(/edges\.e1\.target: refers to unknown node "ghost"/);
  });

  it('rejects an edge from a node to itself', () => {
    const doc = validDoc();
    const bad = { ...doc, edges: { e1: { ...doc.edges.e1, target: 'a' } } };
    expect(errorOf(parseDiagram(bad))).toMatch(/connects a node to itself/);
  });

  it('rejects two edges between the same nodes in the same direction', () => {
    const doc = validDoc();
    const bad = {
      ...doc,
      edges: {
        ...doc.edges,
        e2: { id: 'e2', source: 'a', sourcePort: 'bottom', target: 'b', targetPort: 'top' },
      },
    };
    expect(errorOf(parseDiagram(bad))).toMatch(/duplicates another edge/);
  });

  it('reports at most three problems and counts the rest', () => {
    const nodes = Object.fromEntries(
      ['a', 'b', 'c', 'd', 'e'].map((k) => [k, { ...node(k), width: -1 }]),
    );
    const error = errorOf(
      parseDiagram({ version: 2, nodes, nodeOrder: Object.keys(nodes), edges: {} }),
    );
    expect(error.split('\n').filter((line) => line.includes('width'))).toHaveLength(3);
    expect(error).toMatch(/and 2 more problems/);
  });
});

describe('parseDiagramJson', () => {
  it('parses valid JSON text', () => {
    expect(parseDiagramJson(JSON.stringify(validDoc())).ok).toBe(true);
  });

  it('gives a clear message for text that is not JSON', () => {
    expect(errorOf(parseDiagramJson('{ not json'))).toBe('The file is not valid JSON.');
  });
});
