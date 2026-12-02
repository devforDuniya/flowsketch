import { describe, expect, it } from 'vitest';
import {
  centerViewportOn,
  minimapFrame,
  minimapToWorld,
  viewportWorldRect,
  worldToMinimap,
} from './minimap';
import { screenToWorld } from './transform';

describe('viewportWorldRect', () => {
  it('is the canvas area expressed in world coordinates', () => {
    expect(viewportWorldRect({ x: -200, y: 100, zoom: 2 }, { width: 800, height: 600 })).toEqual({
      x: 100,
      y: -50,
      width: 400,
      height: 300,
    });
  });
});

describe('minimapFrame', () => {
  const minimap = { width: 200, height: 140 };

  it('fits content and the visible area inside the minimap with padding', () => {
    const frame = minimapFrame(
      { x: 0, y: 0, width: 1000, height: 200 },
      { x: 0, y: 0, width: 400, height: 300 },
      minimap,
      10,
    );
    // World is 1000×300; width limits: (200 - 20) / 1000 = 0.18
    expect(frame.scale).toBeCloseTo(0.18);
    const topLeft = worldToMinimap({ x: 0, y: 0 }, frame);
    const bottomRight = worldToMinimap({ x: 1000, y: 300 }, frame);
    expect(topLeft.x).toBeCloseTo(10);
    expect(bottomRight.x).toBeCloseTo(190);
    // Centred vertically: (140 - 300 * 0.18) / 2 = 43
    expect(topLeft.y).toBeCloseTo(43);
  });

  it('keeps the viewport on the map when it is far away from the content', () => {
    const visible = { x: 5000, y: 5000, width: 400, height: 300 };
    const frame = minimapFrame({ x: 0, y: 0, width: 100, height: 100 }, visible, minimap);
    const viewTopLeft = worldToMinimap(visible, frame);
    const viewBottomRight = worldToMinimap({ x: 5400, y: 5300 }, frame);
    for (const p of [viewTopLeft, viewBottomRight]) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(minimap.width);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(minimap.height);
    }
  });

  it('works for an empty diagram by mapping just the visible area', () => {
    const frame = minimapFrame(null, { x: 0, y: 0, width: 800, height: 600 }, minimap, 0);
    // Height limits: 140 / 600
    expect(frame.scale).toBeCloseTo(140 / 600);
  });
});

describe('minimap ↔ world', () => {
  it('round-trips points', () => {
    const frame = { scale: 0.25, offsetX: 12, offsetY: -7 };
    const world = { x: 123.5, y: -40 };
    expect(minimapToWorld(worldToMinimap(world, frame), frame)).toEqual(world);
  });
});

describe('centerViewportOn', () => {
  it('puts the world point at the centre of the canvas at the same zoom', () => {
    const canvas = { width: 800, height: 600 };
    const next = centerViewportOn({ x: 1000, y: -200 }, { x: 0, y: 0, zoom: 1.5 }, canvas);
    expect(next.zoom).toBe(1.5);
    expect(screenToWorld({ x: 400, y: 300 }, next)).toEqual({ x: 1000, y: -200 });
  });
});
