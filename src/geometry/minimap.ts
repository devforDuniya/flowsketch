import { unionRects } from './bounds';
import type { Point, Rect, Size, Viewport } from './types';

/**
 * Maps world coordinates into a minimap of a given size:
 *
 *   minimap = world * scale + offset
 */
export interface MinimapFrame {
  scale: number;
  offsetX: number;
  offsetY: number;
}

/** The part of the world currently visible in the editor canvas. */
export function viewportWorldRect(viewport: Viewport, canvas: Size): Rect {
  return {
    x: -viewport.x / viewport.zoom,
    y: -viewport.y / viewport.zoom,
    width: canvas.width / viewport.zoom,
    height: canvas.height / viewport.zoom,
  };
}

/**
 * Fits the union of the content and the visible area into the minimap, so
 * the viewport rectangle is always on the map even when it's far from the
 * diagram. Centred, with `padding` px of margin.
 */
export function minimapFrame(
  content: Rect | null,
  visible: Rect,
  minimap: Size,
  padding = 8,
): MinimapFrame {
  const world = unionRects(content ? [content, visible] : [visible]) ?? visible;
  const availableWidth = Math.max(1, minimap.width - padding * 2);
  const availableHeight = Math.max(1, minimap.height - padding * 2);
  const scale = Math.min(
    availableWidth / Math.max(world.width, 1),
    availableHeight / Math.max(world.height, 1),
  );
  return {
    scale,
    offsetX: (minimap.width - world.width * scale) / 2 - world.x * scale,
    offsetY: (minimap.height - world.height * scale) / 2 - world.y * scale,
  };
}

export function worldToMinimap(point: Point, frame: MinimapFrame): Point {
  return { x: point.x * frame.scale + frame.offsetX, y: point.y * frame.scale + frame.offsetY };
}

export function minimapToWorld(point: Point, frame: MinimapFrame): Point {
  return { x: (point.x - frame.offsetX) / frame.scale, y: (point.y - frame.offsetY) / frame.scale };
}

/** Viewport (same zoom) that puts `world` at the centre of the canvas. */
export function centerViewportOn(world: Point, viewport: Viewport, canvas: Size): Viewport {
  return {
    zoom: viewport.zoom,
    x: canvas.width / 2 - world.x * viewport.zoom,
    y: canvas.height / 2 - world.y * viewport.zoom,
  };
}
