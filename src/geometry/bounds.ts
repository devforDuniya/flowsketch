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
  /**
   * Screen space covered by floating UI (toolbar, side panels) on each side.
   * Content is framed in the area that remains, so it isn't hidden behind them.
   */
  insets?: Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>;
}

/** Viewport that centres `content` (world rect) in a canvas of `canvas` size (screen px), minus any insets. */
export function fitRectInViewport(
  content: Rect,
  canvas: Size,
  { padding = 48, maxZoom = 1, insets = {} }: FitOptions = {},
): Viewport {
  const { top = 0, right = 0, bottom = 0, left = 0 } = insets;
  const area = {
    x: left,
    y: top,
    width: Math.max(1, canvas.width - left - right),
    height: Math.max(1, canvas.height - top - bottom),
  };
  const availableWidth = Math.max(1, area.width - padding * 2);
  const availableHeight = Math.max(1, area.height - padding * 2);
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
    x: area.x + area.width / 2 - centerX * zoom,
    y: area.y + area.height / 2 - centerY * zoom,
  };
}
