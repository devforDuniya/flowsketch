import type { PortSide } from '../geometry/bezier';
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
}

export interface DiagramEdge {
  id: Id;
  source: Id;
  sourcePort: PortSide;
  target: Id;
  targetPort: PortSide;
}

export const DOC_VERSION = 1;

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
