import { screenToWorld } from './transform';
import type { Point, Viewport } from './types';

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;
/** Multiplier used by the toolbar's zoom in / zoom out buttons. */
export const ZOOM_STEP = 1.2;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/**
 * Changes zoom while keeping the world point under `anchor` (a screen point)
 * fixed on screen.
 *
 * The world point under the anchor is w = (anchor - offset) / zoom. For w to
 * still map to `anchor` at the new zoom we need anchor = w * nextZoom + nextOffset,
 * so nextOffset = anchor - w * nextZoom.
 */
export function zoomAtPoint(viewport: Viewport, anchor: Point, nextZoom: number): Viewport {
  const zoom = clampZoom(nextZoom);
  if (zoom === viewport.zoom) return viewport;
  const world = screenToWorld(anchor, viewport);
  return {
    zoom,
    x: anchor.x - world.x * zoom,
    y: anchor.y - world.y * zoom,
  };
}

/**
 * Converts a wheel delta (in pixels) to a multiplicative zoom factor.
 * Exponential, so scrolling up then down by the same amount returns to the
 * same zoom, and small trackpad-pinch deltas give proportionally small steps.
 */
export function wheelZoomFactor(deltaY: number, sensitivity = 0.002): number {
  return Math.exp(-deltaY * sensitivity);
}
