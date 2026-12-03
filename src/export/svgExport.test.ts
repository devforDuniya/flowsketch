import { describe, expect, it } from 'vitest';
import { createEmptyDoc } from '../model/doc';
import { PALETTE } from '../model/palette';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { parseDiagramJson } from '../persistence/schema';
import { exportFilename } from './download';
import { exportJson } from './jsonExport';
import { escapeXml, exportSvg } from './svgExport';

function node(id: string, x: number, y: number, overrides: Partial<DiagramNode> = {}): DiagramNode {
  return {
    id,
    x,
    y,
    width: 160,
    height: 64,
    label: id,
    shape: 'rect',
    fill: 'white',
    ...overrides,
  };
}

function sampleDoc(): DiagramDoc {
  return {
    version: 2,
    nodes: {
      a: node('a', 100, 100, { label: 'Start', shape: 'rounded', fill: 'blue' }),
      b: node('b', 400, 100, { label: 'A < B & "C"', shape: 'diamond' }),
      c: node('c', 100, 300, { shape: 'ellipse' }),
    },
    nodeOrder: ['a', 'b', 'c'],
    edges: {
      e1: { id: 'e1', source: 'a', sourcePort: 'right', target: 'b', targetPort: 'left' },
      e2: { id: 'e2', source: 'a', sourcePort: 'bottom', target: 'c', targetPort: 'top' },
    },
  };
}

function parse(svg: string): Document {
  const xml = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(xml.querySelector('parsererror')).toBeNull();
  return xml;
}

describe('exportSvg', () => {
  it('returns null for an empty diagram', () => {
    expect(exportSvg(createEmptyDoc())).toBeNull();
  });

  it('produces well-formed XML with an <svg> root in the SVG namespace', () => {
    const result = exportSvg(sampleDoc());
    if (!result) throw new Error('expected an export');
    const root = parse(result.svg).documentElement;
    expect(root.localName).toBe('svg');
    expect(root.namespaceURI).toBe('http://www.w3.org/2000/svg');
  });

  it('frames the content with 32px padding, independent of pan and zoom', () => {
    const result = exportSvg(sampleDoc());
    if (!result) throw new Error('expected an export');
    const root = parse(result.svg).documentElement;
    // Nodes span x 100–560 and y 100–364; edge curves stay inside that box here.
    expect(root.getAttribute('viewBox')).toBe('68 68 524 328');
    expect(root.getAttribute('width')).toBe('524');
    expect(root.getAttribute('height')).toBe('328');
    expect(result).toMatchObject({ width: 524, height: 328 });
  });

  it('includes every node with its shape, colours and label', () => {
    const result = exportSvg(sampleDoc());
    if (!result) throw new Error('expected an export');
    const xml = parse(result.svg);
    expect(xml.querySelector('rect[rx="12"]')?.getAttribute('fill')).toBe(PALETTE.blue.fill);
    expect(xml.querySelector('polygon')).not.toBeNull();
    expect(xml.querySelector('ellipse')).not.toBeNull();
    expect([...xml.querySelectorAll('text')].map((t) => t.textContent)).toEqual([
      'Start',
      'A < B & "C"',
      'c',
    ]);
  });

  it('includes every edge with an arrowhead marker defined in the file', () => {
    const result = exportSvg(sampleDoc());
    if (!result) throw new Error('expected an export');
    const xml = parse(result.svg);
    const edges = xml.querySelectorAll('path[marker-end]');
    expect(edges).toHaveLength(2);
    expect(edges[0]?.getAttribute('marker-end')).toBe('url(#arrow)');
    expect(xml.querySelector('marker#arrow')).not.toBeNull();
  });

  it('is fully standalone: no classes, styles, scripts or external references', () => {
    const result = exportSvg(sampleDoc());
    if (!result) throw new Error('expected an export');
    const xml = parse(result.svg);
    expect(
      xml.querySelectorAll('[class], [style], script, foreignObject, image, use'),
    ).toHaveLength(0);
    expect(result.svg).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  });

  it('escapes label text so it cannot inject markup', () => {
    const doc = sampleDoc();
    const evil = {
      ...doc,
      nodes: { ...doc.nodes, a: node('a', 0, 0, { label: '</text><script>x</script>' }) },
    };
    const result = exportSvg(evil);
    if (!result) throw new Error('expected an export');
    const xml = parse(result.svg);
    expect(xml.querySelector('script')).toBeNull();
    expect(xml.querySelector('text')?.textContent).toBe('</text><script>x</script>');
  });

  it('widens the frame to include edges that bulge past the nodes', () => {
    const doc: DiagramDoc = {
      version: 2,
      nodes: { a: node('a', 0, 100), b: node('b', 400, 100) },
      nodeOrder: ['a', 'b'],
      edges: { e: { id: 'e', source: 'a', sourcePort: 'top', target: 'b', targetPort: 'top' } },
    };
    const result = exportSvg(doc);
    if (!result) throw new Error('expected an export');
    const [, minY] = (parse(result.svg).documentElement.getAttribute('viewBox') ?? '')
      .split(' ')
      .map(Number);
    // The curve arcs above y = 100, so the frame starts above 100 - 32.
    expect(minY).toBeLessThan(68);
  });
});

describe('escapeXml', () => {
  it('escapes the five XML special characters', () => {
    expect(escapeXml(`<a href="x">&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&apos;&lt;/a&gt;',
    );
  });
});

describe('exportJson', () => {
  it('produces versioned JSON that import accepts unchanged', () => {
    const doc = sampleDoc();
    const json = exportJson(doc);
    expect(json).toContain('"version": 2');
    expect(parseDiagramJson(json)).toEqual({ ok: true, doc });
  });
});

describe('exportFilename', () => {
  it('names files by app and local date', () => {
    expect(exportFilename('svg', new Date(2026, 0, 5))).toBe('flowsketch-2026-01-05.svg');
  });
});
