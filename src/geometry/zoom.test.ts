import { describe, expect, it } from 'vitest';
import { screenToWorld } from './transform';
import type { Viewport } from './types';
import { clampZoom, MAX_ZOOM, MIN_ZOOM, wheelZoomFactor, zoomAtPoint } from './zoom';

describe('clampZoom', () => {
  it('keeps zoom between 25% and 400%', () => {
    expect(clampZoom(0.01)).toBe(MIN_ZOOM);
    expect(clampZoom(99)).toBe(MAX_ZOOM);
    expect(clampZoom(1.5)).toBe(1.5);
    expect(MIN_ZOOM).toBe(0.25);
    expect(MAX_ZOOM).toBe(4);
  });
});

describe('zoomAtPoint', () => {
  const cases: {
    name: string;
    viewport: Viewport;
    anchor: { x: number; y: number };
    zoom: number;
  }[] = [
    {
      name: 'zooming in from 100%',
      viewport: { x: 0, y: 0, zoom: 1 },
      anchor: { x: 300, y: 200 },
      zoom: 2,
    },
    {
      name: 'zooming out from a panned view',
      viewport: { x: -420, y: 133, zoom: 1.7 },
      anchor: { x: 15, y: 640 },
      zoom: 0.6,
    },
    {
      name: 'zooming at the canvas origin',
      viewport: { x: 50, y: 50, zoom: 0.5 },
      anchor: { x: 0, y: 0 },
      zoom: 3,
    },
  ];

  it.each(cases)(
    'keeps the world point under the cursor fixed when $name',
    ({ viewport, anchor, zoom }) => {
      const before = screenToWorld(anchor, viewport);
      const next = zoomAtPoint(viewport, anchor, zoom);
      const after = screenToWorld(anchor, next);
      expect(next.zoom).toBe(zoom);
      expect(after.x).toBeCloseTo(before.x, 9);
      expect(after.y).toBeCloseTo(before.y, 9);
    },
  );

  it('clamps the requested zoom and still keeps the anchor fixed', () => {
    const viewport: Viewport = { x: 10, y: 20, zoom: 3 };
    const anchor = { x: 400, y: 300 };
    const next = zoomAtPoint(viewport, anchor, 10);
    expect(next.zoom).toBe(MAX_ZOOM);
    expect(screenToWorld(anchor, next).x).toBeCloseTo(screenToWorld(anchor, viewport).x, 9);
  });

  it('returns the same viewport object when the zoom would not change', () => {
    const viewport: Viewport = { x: 0, y: 0, zoom: MAX_ZOOM };
    expect(zoomAtPoint(viewport, { x: 5, y: 5 }, 8)).toBe(viewport);
  });
});

describe('wheelZoomFactor', () => {
  it('zooms in when scrolling up and out when scrolling down', () => {
    expect(wheelZoomFactor(-100)).toBeGreaterThan(1);
    expect(wheelZoomFactor(100)).toBeLessThan(1);
    expect(wheelZoomFactor(0)).toBe(1);
  });

  it('returns to the starting zoom after equal up and down scrolls', () => {
    expect(wheelZoomFactor(-120) * wheelZoomFactor(120)).toBeCloseTo(1, 12);
  });
});
