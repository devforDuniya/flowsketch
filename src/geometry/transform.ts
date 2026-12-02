import type { Point, Viewport } from './types';

export const IDENTITY_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 };

export function screenToWorld(point: Point, viewport: Viewport): Point {
  return {
    x: (point.x - viewport.x) / viewport.zoom,
    y: (point.y - viewport.y) / viewport.zoom,
  };
}

export function worldToScreen(point: Point, viewport: Viewport): Point {
  return {
    x: point.x * viewport.zoom + viewport.x,
    y: point.y * viewport.zoom + viewport.y,
  };
}

/** A pointer movement in screen pixels, expressed in world units. Translation doesn't apply to deltas. */
export function screenDeltaToWorld(delta: Point, zoom: number): Point {
  return { x: delta.x / zoom, y: delta.y / zoom };
}

/** SVG `transform` attribute for the world layer. */
export function viewportToSvgTransform(viewport: Viewport): string {
  return `translate(${viewport.x} ${viewport.y}) scale(${viewport.zoom})`;
}
