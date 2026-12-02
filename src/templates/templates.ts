import { layeredLayout, type LayoutDirection } from '../layout/layered';
import type { PaletteColor } from '../model/palette';
import { DOC_VERSION, type DiagramDoc, type Shape } from '../model/types';

interface TemplateNode {
  key: string;
  label: string;
  shape?: Shape;
  fill?: PaletteColor;
  width?: number;
  height?: number;
}

export interface TemplateSpec {
  id: string;
  name: string;
  description: string;
  direction: LayoutDirection;
  nodes: TemplateNode[];
  /** [from key, to key] */
  edges: [string, string][];
}

/**
 * Templates are written as plain graphs (no coordinates): the layout engine
 * positions them, the same one behind "Tidy up". Every template is validated
 * by the persistence schema in tests.
 */
export const TEMPLATES: TemplateSpec[] = [
  {
    id: 'signup-funnel',
    name: 'Sign-up funnel',
    description: 'From landing page to first dashboard visit, with an email-verification loop.',
    direction: 'LR',
    nodes: [
      { key: 'landing', label: 'Landing page', fill: 'slate' },
      { key: 'form', label: 'Sign-up form', fill: 'blue' },
      {
        key: 'verified',
        label: 'Email verified?',
        shape: 'diamond',
        fill: 'yellow',
        width: 176,
        height: 96,
      },
      { key: 'resend', label: 'Resend email', shape: 'rect', fill: 'orange' },
      { key: 'tour', label: 'Onboarding tour', fill: 'green' },
      { key: 'dashboard', label: 'Dashboard', shape: 'ellipse', fill: 'purple' },
    ],
    edges: [
      ['landing', 'form'],
      ['form', 'verified'],
      ['verified', 'tour'],
      ['verified', 'resend'],
      ['resend', 'verified'],
      ['tour', 'dashboard'],
    ],
  },
  {
    id: 'ci-cd',
    name: 'CI/CD pipeline',
    description: 'Parallel checks, an end-to-end gate, a preview deploy and a release approval.',
    direction: 'LR',
    nodes: [
      { key: 'push', label: 'Push to main', shape: 'ellipse', fill: 'slate' },
      { key: 'lint', label: 'Lint & typecheck', fill: 'blue' },
      { key: 'unit', label: 'Unit tests', fill: 'blue' },
      { key: 'build', label: 'Build', fill: 'blue' },
      { key: 'e2e', label: 'E2E tests', fill: 'purple' },
      { key: 'preview', label: 'Deploy preview', fill: 'green' },
      {
        key: 'approve',
        label: 'Approved?',
        shape: 'diamond',
        fill: 'yellow',
        width: 160,
        height: 96,
      },
      { key: 'prod', label: 'Deploy to production', fill: 'green', width: 192 },
      { key: 'fix', label: 'Fix and re-run', shape: 'rect', fill: 'red' },
    ],
    edges: [
      ['push', 'lint'],
      ['push', 'unit'],
      ['push', 'build'],
      ['lint', 'e2e'],
      ['unit', 'e2e'],
      ['build', 'e2e'],
      ['e2e', 'preview'],
      ['preview', 'approve'],
      ['approve', 'prod'],
      ['approve', 'fix'],
    ],
  },
  {
    id: 'support-triage',
    name: 'Support triage',
    description: 'Route an incoming ticket to the right team and close the loop.',
    direction: 'TB',
    nodes: [
      { key: 'ticket', label: 'Ticket received', shape: 'ellipse', fill: 'slate' },
      {
        key: 'category',
        label: 'Category?',
        shape: 'diamond',
        fill: 'yellow',
        width: 160,
        height: 96,
      },
      { key: 'billing', label: 'Billing team', fill: 'blue' },
      { key: 'engineering', label: 'Engineering', fill: 'red' },
      { key: 'docs', label: 'Help-centre reply', fill: 'green' },
      { key: 'fix', label: 'Ship a fix', shape: 'rect', fill: 'orange' },
      { key: 'resolved', label: 'Resolved', shape: 'ellipse', fill: 'green' },
    ],
    edges: [
      ['ticket', 'category'],
      ['category', 'billing'],
      ['category', 'engineering'],
      ['category', 'docs'],
      ['engineering', 'fix'],
      ['billing', 'resolved'],
      ['fix', 'resolved'],
      ['docs', 'resolved'],
    ],
  },
];

/** Turns a template into a laid-out document (node keys become ids). */
export function buildTemplate(spec: TemplateSpec): DiagramDoc {
  const doc: DiagramDoc = {
    version: DOC_VERSION,
    nodes: Object.fromEntries(
      spec.nodes.map((n) => [
        n.key,
        {
          id: n.key,
          x: 0,
          y: 0,
          width: n.width ?? 160,
          height: n.height ?? 64,
          label: n.label,
          shape: n.shape ?? 'rounded',
          fill: n.fill ?? 'white',
        },
      ]),
    ),
    nodeOrder: spec.nodes.map((n) => n.key),
    edges: Object.fromEntries(
      spec.edges.map(([source, target], i) => [
        `e${i}`,
        { id: `e${i}`, source, sourcePort: 'right' as const, target, targetPort: 'left' as const },
      ]),
    ),
  };
  const { positions, ports } = layeredLayout(doc, {
    direction: spec.direction,
    layerGap: 80,
    nodeGap: 36,
  });
  for (const [id, p] of positions) {
    const node = doc.nodes[id];
    if (node) doc.nodes[id] = { ...node, x: p.x, y: p.y };
  }
  for (const [id, port] of ports) {
    const edge = doc.edges[id];
    if (edge) doc.edges[id] = { ...edge, ...port };
  }
  return doc;
}
