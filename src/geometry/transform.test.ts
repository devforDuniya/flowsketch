import { describe, expect, it } from 'vitest';
import {
  IDENTITY_VIEWPORT,
  screenDeltaToWorld,
  screenToWorld,
  viewportToSvgTransform,
  worldToScreen,
} from './transform';
import type { Viewport } from './types';

const viewport: Viewport = { x: 100, y: -50, zoom: 2 };

describe('screen ↔ world transforms', () => {
  it('leaves points unchanged with the identity viewport', () => {
    expect(screenToWorld({ x: 12, y: 34 }, IDENTITY_VIEWPORT)).toEqual({ x: 12, y: 34 });
    expect(worldToScreen({ x: 12, y: 34 }, IDENTITY_VIEWPORT)).toEqual({ x: 12, y: 34 });
  });

  it('maps the world origin to the viewport offset on screen', () => {
    expect(worldToScreen({ x: 0, y: 0 }, viewport)).toEqual({ x: 100, y: -50 });
  });

  it('applies zoom then offset when going from world to screen', () => {
    expect(worldToScreen({ x: 10, y: 20 }, viewport)).toEqual({ x: 120, y: -10 });
  });

  it('inverts worldToScreen exactly with screenToWorld', () => {
    const world = { x: -37.5, y: 812.25 };
    expect(screenToWorld(worldToScreen(world, viewport), viewport)).toEqual(world);
  });

  it('scales pointer deltas by zoom but ignores the offset', () => {
    expect(screenDeltaToWorld({ x: 20, y: -8 }, 2)).toEqual({ x: 10, y: -4 });
  });

  it('builds an SVG transform that translates then scales', () => {
    expect(viewportToSvgTransform(viewport)).toBe('translate(100 -50) scale(2)');
  });
});
