import type { PaletteColor } from '../model/palette';
import type { DiagramDoc, Id, Shape } from '../model/types';

/** A property shared by every selected node, or 'mixed' when they differ. */
export type Shared<T> = T | 'mixed';

/**
 * Node properties the panel shows for a selection. Deliberately only
 * primitives: the panel reads it through useShallow, which compares
 * top-level values by identity, so arrays or objects here would look
 * "changed" on every store update and re-render forever.
 */
export interface NodeSummary {
  shape: Shared<Shape> | null;
  fill: Shared<PaletteColor> | null;
  width: Shared<number> | null;
  height: Shared<number> | null;
  /** Only for a single node. */
  label: string | null;
}

function shared<T>(values: readonly T[]): Shared<T> | null {
  const [first] = values;
  if (first === undefined) return null;
  return values.every((value) => value === first) ? first : 'mixed';
}

/** Selected ids that still exist, in a stable order (paint order for nodes). */
export function existingNodeIds(doc: DiagramDoc, selected: ReadonlySet<Id>): Id[] {
  return doc.nodeOrder.filter((id) => selected.has(id));
}

export function existingEdgeIds(doc: DiagramDoc, selected: ReadonlySet<Id>): Id[] {
  return [...selected].filter((id) => id in doc.edges);
}

export function summarizeNodes(doc: DiagramDoc, nodeIds: readonly Id[]): NodeSummary {
  const nodes = nodeIds.map((id) => doc.nodes[id]).filter((node) => node !== undefined);
  const [only] = nodes;
  return {
    shape: shared(nodes.map((n) => n.shape)),
    fill: shared(nodes.map((n) => n.fill)),
    width: shared(nodes.map((n) => n.width)),
    height: shared(nodes.map((n) => n.height)),
    label: nodes.length === 1 && only ? only.label : null,
  };
}
