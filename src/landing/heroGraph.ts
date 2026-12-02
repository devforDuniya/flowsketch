import { curveToPath } from '../geometry/bezier';
import { expandRect } from '../geometry/bounds';
import { docContentBounds, edgeGeometry } from '../model/doc';
import { buildTemplate, type TemplateSpec } from '../templates/templates';

/**
 * The landing-page hero is a real FlowSketch diagram: positioned by the same
 * layered layout engine and drawn with the same Bézier edge geometry as the
 * editor, then animated by the landing page.
 */
const HERO_SPEC: TemplateSpec = {
  id: 'hero',
  name: 'How a diagram comes together',
  description: '',
  direction: 'LR',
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

export const heroDoc = buildTemplate(HERO_SPEC);

const bounds = expandRect(docContentBounds(heroDoc) ?? { x: 0, y: 0, width: 1, height: 1 }, 24);
export const heroViewBox = `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`;

/** Nodes in flow order (left to right), so the entrance reads like the diagram is being built. */
export const heroNodes = [...heroDoc.nodeOrder]
  .map((id) => heroDoc.nodes[id])
  .filter((node) => node !== undefined)
  .sort((a, b) => a.x - b.x || a.y - b.y);

export const heroEdges = Object.values(heroDoc.edges).flatMap((edge) => {
  const curve = edgeGeometry(heroDoc.nodes, edge);
  return curve ? [{ id: edge.id, source: edge.source, d: curveToPath(curve), curve }] : [];
});

export const NODE_STAGGER = 0.14;
export const NODES_DONE = heroNodes.length * NODE_STAGGER + 0.3;
export const EDGE_STAGGER = 0.12;
/** When the hero diagram has finished drawing itself, in seconds. */
export const HERO_BUILD_SECONDS = NODES_DONE + heroEdges.length * EDGE_STAGGER + 0.5;
