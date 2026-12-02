import type { Point, Rect, Size, Viewport } from './types';
import { clampZoom } from './zoom';

/** Normalised rectangle between two corner points (e.g. a marquee dragged in any direction). */
export function rectFromPoints(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

/** True when the rectangles overlap by a positive area. Touching edges don't count. */
export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Smallest rectangle containing all of `rects`, or null if there are none. */
export function unionRects(rects: Iterable<Rect>): Rect | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let any = false;
  for (const r of rects) {
    any = true;
    minX = Math.min(minX, r.x);
    minY = Math.min(minY, r.y);
    maxX = Math.max(maxX, r.x + r.width);
    maxY = Math.max(maxY, r.y + r.height);
  }
  return any ? { x: minX, y: minY, width: maxX - minX, height: maxY - minY } : null;
}

export function expandRect(rect: Rect, padding: number): Rect {
  return {
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

export interface FitOptions {
  /** Screen pixels left empty around the content. */
  padding?: number;
  /**
   * Upper zoom limit for fitting. Defaults to 100% so fitting a single small
   * node doesn't blow it up to 400%.
   */
  maxZoom?: number;
}

/** Viewport that centres `content` (world rect) in a canvas of `canvas` size (screen px). */
export function fitRectInViewport(
  content: Rect,
  canvas: Size,
  { padding = 48, maxZoom = 1 }: FitOptions = {},
): Viewport {
  const availableWidth = Math.max(1, canvas.width - padding * 2);
  const availableHeight = Math.max(1, canvas.height - padding * 2);
  const zoom = clampZoom(
    Math.min(
      availableWidth / Math.max(content.width, 1),
      availableHeight / Math.max(content.height, 1),
      maxZoom,
    ),
  );
  const centerX = content.x + content.width / 2;
  const centerY = content.y + content.height / 2;
  return {
    zoom,
    x: canvas.width / 2 - centerX * zoom,
    y: canvas.height / 2 - centerY * zoom,
  };
}
