import { describe, expect, it } from 'vitest';
import {
  expandRect,
  fitRectInViewport,
  rectFromPoints,
  rectsIntersect,
  unionRects,
} from './bounds';
import { worldToScreen } from './transform';
import { MIN_ZOOM } from './zoom';

describe('rectFromPoints', () => {
  it('normalises a rectangle dragged up and to the left', () => {
    expect(rectFromPoints({ x: 50, y: 40 }, { x: 10, y: 0 })).toEqual({
      x: 10,
      y: 0,
      width: 40,
      height: 40,
    });
  });
});

describe('rectsIntersect', () => {
  const a = { x: 0, y: 0, width: 100, height: 100 };

  it('detects overlapping rectangles', () => {
    expect(rectsIntersect(a, { x: 90, y: 90, width: 50, height: 50 })).toBe(true);
  });

  it('detects a rectangle fully inside another', () => {
    expect(rectsIntersect(a, { x: 10, y: 10, width: 5, height: 5 })).toBe(true);
  });

  it('does not count rectangles that only touch at an edge', () => {
    expect(rectsIntersect(a, { x: 100, y: 0, width: 50, height: 50 })).toBe(false);
  });

  it('rejects rectangles that are apart', () => {
    expect(rectsIntersect(a, { x: 200, y: 200, width: 10, height: 10 })).toBe(false);
  });
});

describe('unionRects (content bounds)', () => {
  it('returns null when there is no content', () => {
    expect(unionRects([])).toBeNull();
  });

  it('wraps every rectangle', () => {
    expect(
      unionRects([
        { x: 0, y: 0, width: 10, height: 10 },
        { x: -20, y: 30, width: 5, height: 5 },
        { x: 100, y: -5, width: 1, height: 1 },
      ]),
    ).toEqual({ x: -20, y: -5, width: 121, height: 40 });
  });

  it('accepts any iterable, such as a generator', () => {
    function* rects() {
      yield { x: 1, y: 2, width: 3, height: 4 };
    }
    expect(unionRects(rects())).toEqual({ x: 1, y: 2, width: 3, height: 4 });
  });
});

describe('expandRect', () => {
  it('grows a rectangle equally on all sides', () => {
    expect(expandRect({ x: 0, y: 0, width: 10, height: 10 }, 5)).toEqual({
      x: -5,
      y: -5,
      width: 20,
      height: 20,
    });
  });
});

describe('fitRectInViewport (fit to content)', () => {
  const canvas = { width: 1000, height: 600 };

  it('centres the content on the canvas', () => {
    const content = { x: 200, y: 100, width: 400, height: 200 };
    const viewport = fitRectInViewport(content, canvas);
    const center = worldToScreen({ x: 400, y: 200 }, viewport);
    expect(center.x).toBeCloseTo(500);
    expect(center.y).toBeCloseTo(300);
  });

  it('zooms out so large content fits inside the padding', () => {
    const content = { x: 0, y: 0, width: 2000, height: 500 };
    const viewport = fitRectInViewport(content, canvas, { padding: 50 });
    // Width is the limiting axis: (1000 - 2 * 50) / 2000 = 0.45
    expect(viewport.zoom).toBeCloseTo(0.45);
    const topLeft = worldToScreen({ x: 0, y: 0 }, viewport);
    const bottomRight = worldToScreen({ x: 2000, y: 500 }, viewport);
    expect(topLeft.x).toBeCloseTo(50);
    expect(bottomRight.x).toBeCloseTo(950);
  });

  it('does not zoom in past 100% for small content by default', () => {
    const viewport = fitRectInViewport({ x: 0, y: 0, width: 50, height: 50 }, canvas);
    expect(viewport.zoom).toBe(1);
  });

  it('never zooms out past the 25% minimum', () => {
    const viewport = fitRectInViewport({ x: 0, y: 0, width: 100_000, height: 100 }, canvas);
    expect(viewport.zoom).toBe(MIN_ZOOM);
  });

  it('centres content in the area left free by insets (e.g. a side panel)', () => {
    const content = { x: 0, y: 0, width: 100, height: 100 };
    const viewport = fitRectInViewport(content, canvas, { insets: { right: 300, left: 100 } });
    // Free area spans x 100–700; its centre (400) shows the content's centre (50).
    expect(worldToScreen({ x: 50, y: 50 }, viewport).x).toBeCloseTo(400);
  });
});
