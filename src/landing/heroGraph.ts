import { curveToPath } from '../geometry/bezier';
import { expandRect } from '../geometry/bounds';
import type { LayoutDirection } from '../layout/layered';
import { docContentBounds, edgeGeometry } from '../model/doc';
import { buildTemplate, type TemplateSpec } from '../templates/templates';

/**
 * The landing-page hero is a real FlowSketch diagram: positioned by the same
 * layered layout engine and drawn with the same Bézier edge geometry as the
 * editor. It's laid out twice: left-to-right for wide screens and
 * top-to-bottom for phones, so labels stay readable everywhere.
 */
const HERO_SPEC: Omit<TemplateSpec, 'direction'> = {
  id: 'hero',
  name: 'How a diagram comes together',
  description: '',
  nodes: [
    { key: 'idea', label: 'Idea', shape: 'ellipse', fill: 'slate', width: 128 },
    { key: 'sketch', label: 'Sketch nodes', fill: 'blue' },
    { key: 'connect', label: 'Connect', fill: 'blue', width: 136 },
    {
      key: 'review',
      label: 'Looks right?',
      shape: 'diamond',
      fill: 'yellow',
      width: 168,
      height: 96,
    },
    { key: 'tidy', label: 'Tidy up', fill: 'purple', width: 136 },
    { key: 'play', label: 'Play the flow', fill: 'green' },
    { key: 'ship', label: 'Export & share', shape: 'ellipse', fill: 'green' },
  ],
  edges: [
    ['idea', 'sketch'],
    ['sketch', 'connect'],
    ['connect', 'review'],
    ['review', 'play'],
    ['review', 'tidy'],
    ['tidy', 'review'],
    ['play', 'ship'],
  ],
};

export const NODE_STAGGER = 0.14;
export const EDGE_STAGGER = 0.12;

function buildHero(direction: LayoutDirection) {
  const doc = buildTemplate({ ...HERO_SPEC, direction });
  const bounds = expandRect(docContentBounds(doc) ?? { x: 0, y: 0, width: 1, height: 1 }, 24);
  const horizontal = direction === 'LR';
  // Nodes in flow order, so the entrance reads like the diagram is being built.
  const nodes = [...doc.nodeOrder]
    .map((id) => doc.nodes[id])
    .filter((node) => node !== undefined)
    .sort((a, b) => (horizontal ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x));
  const edges = Object.values(doc.edges).flatMap((edge) => {
    const curve = edgeGeometry(doc.nodes, edge);
    return curve ? [{ id: edge.id, source: edge.source, d: curveToPath(curve) }] : [];
  });
  const nodesDone = nodes.length * NODE_STAGGER + 0.3;
  return {
    viewBox: `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`,
    nodes,
    edges,
    nodeIndex: new Map(nodes.map((node, i) => [node.id, i])),
    nodesDone,
    /** When the diagram has finished drawing itself, in seconds. */
    buildSeconds: nodesDone + edges.length * EDGE_STAGGER + 0.5,
  };
}

export const HERO_WIDE = buildHero('LR');
export const HERO_NARROW = buildHero('TB');
export type HeroLayout = typeof HERO_WIDE;

/** Same graph both ways, so this matches either layout. */
export const HERO_BUILD_SECONDS = HERO_WIDE.buildSeconds;
