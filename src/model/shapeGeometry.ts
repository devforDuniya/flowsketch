import type { Shape } from './types';

export const ROUNDED_CORNER_RADIUS = 12;

/**
 * Renderer-independent description of a node outline in local coordinates
 * (0,0 = top-left of the node). The on-screen NodeShape component and the
 * standalone SVG exporter both draw from this, so exports always match the
 * canvas.
 */
export type ShapeGeometry =
  | { kind: 'rect'; width: number; height: number; rx: number }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'polygon'; points: string };

export function shapeGeometry(shape: Shape, width: number, height: number): ShapeGeometry {
  switch (shape) {
    case 'rect':
      return { kind: 'rect', width, height, rx: 0 };
    case 'rounded':
      return { kind: 'rect', width, height, rx: ROUNDED_CORNER_RADIUS };
    case 'ellipse':
      return { kind: 'ellipse', cx: width / 2, cy: height / 2, rx: width / 2, ry: height / 2 };
    case 'diamond':
      return {
        kind: 'polygon',
        points: `${width / 2},0 ${width},${height / 2} ${width / 2},${height} 0,${height / 2}`,
      };
  }
}
