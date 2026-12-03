import type { PortSide } from '../geometry/bezier';
import type { WidgetSpec } from '../widgets/types';
import type { PaletteColor } from './palette';

export type Id = string;

export const SHAPES = ['rect', 'rounded', 'ellipse', 'diamond'] as const;
export type Shape = (typeof SHAPES)[number];

/** Position and size are in world units; (x, y) is the top-left of the bounding box. */
export interface DiagramNode {
  id: Id;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  shape: Shape;
  fill: PaletteColor;
  /** Present when the node is a live widget (an app, script, display…) rather than a plain shape. */
  widget?: WidgetSpec;
}

export interface DiagramEdge {
  id: Id;
  source: Id;
  sourcePort: PortSide;
  target: Id;
  targetPort: PortSide;
}

/** v2 added widget nodes; v1 documents are migrated on load (see persistence/schema.ts). */
export const DOC_VERSION = 2;

/**
 * The undoable, persisted document. Nodes and edges are keyed by id so a
 * change to one node gives a new object for that node only, and the rest
 * keep their identity (structural sharing). nodeOrder is the paint order:
 * later ids draw on top.
 */
export interface DiagramDoc {
  version: typeof DOC_VERSION;
  nodes: Record<Id, DiagramNode>;
  nodeOrder: Id[];
  edges: Record<Id, DiagramEdge>;
}
