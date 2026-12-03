import { z } from 'zod';
import { PORT_SIDES } from '../geometry/bezier';
import { PALETTE_COLORS } from '../model/palette';
import { DOC_VERSION, SHAPES, type DiagramDoc } from '../model/types';
import {
  DISPLAY_MODES,
  MAX_CODE_LENGTH,
  MAX_HTML_LENGTH,
  MAX_TEXT_LENGTH,
  MAX_URL_LENGTH,
  WIDGET_TYPES,
} from '../widgets/types';

const MAX_COORD = 1_000_000;
export const MIN_NODE_SIZE = 16;
export const MAX_NODE_SIZE = 4096;
export const MAX_LABEL_LENGTH = 500;

const id = z.string().min(1).max(100);
const coord = z.number().min(-MAX_COORD).max(MAX_COORD);
const dimension = z.number().min(MIN_NODE_SIZE).max(MAX_NODE_SIZE);

const finite = z.number().min(-1e12).max(1e12);

const widgetSchema = z.object({
  type: z.enum(WIDGET_TYPES),
  url: z.string().max(MAX_URL_LENGTH).optional(),
  html: z.string().max(MAX_HTML_LENGTH).optional(),
  code: z.string().max(MAX_CODE_LENGTH).optional(),
  display: z.enum(DISPLAY_MODES).optional(),
  min: finite.optional(),
  max: finite.optional(),
  step: finite.optional(),
  value: finite.optional(),
  text: z.string().max(MAX_TEXT_LENGTH).optional(),
});

const nodeSchema = z.object({
  id,
  x: coord,
  y: coord,
  width: dimension,
  height: dimension,
  label: z.string().max(MAX_LABEL_LENGTH),
  shape: z.enum(SHAPES),
  fill: z.enum(PALETTE_COLORS),
  widget: widgetSchema.optional(),
});

const edgeSchema = z.object({
  id,
  source: id,
  sourcePort: z.enum(PORT_SIDES),
  target: id,
  targetPort: z.enum(PORT_SIDES),
});

/**
 * Shape checks come from the object schema; the refinement checks what a
 * shape can't express: ids match their keys, nodeOrder lists every node
 * exactly once, and every edge joins two existing, different nodes with no
 * duplicates.
 */
export const diagramDocSchema = z
  .object({
    version: z.literal(DOC_VERSION),
    nodes: z.record(z.string(), nodeSchema),
    nodeOrder: z.array(id),
    edges: z.record(z.string(), edgeSchema),
  })
  .superRefine((doc, ctx) => {
    for (const [key, node] of Object.entries(doc.nodes)) {
      if (node.id !== key) {
        ctx.addIssue({
          code: 'custom',
          path: ['nodes', key, 'id'],
          message: `must equal its key "${key}"`,
        });
      }
    }

    const seen = new Set<string>();
    for (const [index, nodeId] of doc.nodeOrder.entries()) {
      if (!(nodeId in doc.nodes)) {
        ctx.addIssue({
          code: 'custom',
          path: ['nodeOrder', index],
          message: `refers to unknown node "${nodeId}"`,
        });
      } else if (seen.has(nodeId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['nodeOrder', index],
          message: `lists node "${nodeId}" twice`,
        });
      }
      seen.add(nodeId);
    }
    for (const nodeId of Object.keys(doc.nodes)) {
      if (!seen.has(nodeId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['nodeOrder'],
          message: `is missing node "${nodeId}"`,
        });
      }
    }

    const pairs = new Set<string>();
    for (const [key, edge] of Object.entries(doc.edges)) {
      const path = ['edges', key];
      if (edge.id !== key) {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'id'],
          message: `must equal its key "${key}"`,
        });
      }
      if (!(edge.source in doc.nodes)) {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'source'],
          message: `refers to unknown node "${edge.source}"`,
        });
      }
      if (!(edge.target in doc.nodes)) {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'target'],
          message: `refers to unknown node "${edge.target}"`,
        });
      }
      if (edge.source === edge.target) {
        ctx.addIssue({ code: 'custom', path, message: 'connects a node to itself' });
      }
      const pair = `${edge.source}\u0000${edge.target}`;
      if (pairs.has(pair)) {
        ctx.addIssue({
          code: 'custom',
          path,
          message: `duplicates another edge from "${edge.source}" to "${edge.target}"`,
        });
      }
      pairs.add(pair);
    }
  });

// Compile-time guard: fails `tsc` if the schema and the DiagramDoc type drift apart.
// The single-use type parameters are the standard trick for exact type equality.
/* eslint-disable @typescript-eslint/no-unnecessary-type-parameters */
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
/* eslint-enable @typescript-eslint/no-unnecessary-type-parameters */
type Assert<T extends true> = T;
export type SchemaMatchesDiagramDoc = Assert<Equals<z.infer<typeof diagramDocSchema>, DiagramDoc>>;

export type ParseResult = { ok: true; doc: DiagramDoc } | { ok: false; error: string };

const MAX_REPORTED_ISSUES = 3;

function formatIssues(issues: readonly z.core.$ZodIssue[]): string {
  const lines = issues.slice(0, MAX_REPORTED_ISSUES).map((issue) => {
    const where = issue.path.length > 0 ? issue.path.map(String).join('.') : 'document';
    return `${where}: ${issue.message}`;
  });
  const extra = issues.length - MAX_REPORTED_ISSUES;
  if (extra > 0) lines.push(`…and ${extra} more problem${extra === 1 ? '' : 's'}.`);
  return lines.join('\n');
}

/**
 * Upgrades from each older format version to the next, applied in order
 * before validation, so a file saved by any earlier FlowSketch still opens.
 * Each step only has to handle the version directly before it.
 */
const MIGRATIONS: Record<number, (doc: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 → v2: v2 added optional `widget` on nodes. Nothing in v1 needs to change.
  1: (doc) => ({ ...doc, version: 2 }),
};

export function migrate(
  doc: Record<string, unknown>,
  fromVersion: number,
): Record<string, unknown> {
  let current = doc;
  for (let version = fromVersion; version < DOC_VERSION; version++) {
    const step = MIGRATIONS[version];
    if (!step) throw new Error(`No migration from format version ${version}`);
    current = step(current);
  }
  return current;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates untrusted data (localStorage, an imported file) as a diagram.
 * Never throws; returns a human-readable error instead.
 */
export function parseDiagram(input: unknown): ParseResult {
  if (!isRecord(input)) {
    return { ok: false, error: 'Expected a FlowSketch diagram object.' };
  }
  const { version } = input;
  if (typeof version !== 'number') {
    return {
      ok: false,
      error: 'This is not a FlowSketch diagram: the "version" field is missing.',
    };
  }
  if (version > DOC_VERSION) {
    return {
      ok: false,
      error: `This diagram uses format version ${version}, but this app only supports version ${DOC_VERSION}. It was probably saved by a newer FlowSketch.`,
    };
  }
  if (!Number.isInteger(version) || version < 1) {
    return { ok: false, error: `Unknown diagram format version ${version}.` };
  }
  const result = diagramDocSchema.safeParse(migrate(input, version));
  if (!result.success) {
    return { ok: false, error: `The diagram is invalid:\n${formatIssues(result.error.issues)}` };
  }
  return { ok: true, doc: result.data };
}

/** parseDiagram for raw text, e.g. the contents of an imported .json file. */
export function parseDiagramJson(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' };
  }
  return parseDiagram(data);
}
