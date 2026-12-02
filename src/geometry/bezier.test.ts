import { describe, expect, it } from 'vitest';
import {
  controlOffset,
  curveBounds,
  curveToPath,
  edgeCurve,
  MAX_CONTROL_OFFSET,
  MIN_CONTROL_OFFSET,
  pointOnCurve,
  portPosition,
} from './bezier';
import type { Rect } from './types';

const rect: Rect = { x: 100, y: 50, width: 160, height: 64 };

describe('portPosition', () => {
  it('places each port at the midpoint of its side', () => {
    expect(portPosition(rect, 'top')).toEqual({ x: 180, y: 50 });
    expect(portPosition(rect, 'right')).toEqual({ x: 260, y: 82 });
    expect(portPosition(rect, 'bottom')).toEqual({ x: 180, y: 114 });
    expect(portPosition(rect, 'left')).toEqual({ x: 100, y: 82 });
  });
});

describe('controlOffset', () => {
  it('is half the distance between endpoints in the normal range', () => {
    expect(controlOffset({ x: 0, y: 0 }, { x: 200, y: 0 })).toBe(100);
  });

  it('never drops below the minimum for very short edges', () => {
    expect(controlOffset({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(MIN_CONTROL_OFFSET);
  });

  it('never exceeds the maximum for very long edges', () => {
    expect(controlOffset({ x: 0, y: 0 }, { x: 5000, y: 0 })).toBe(MAX_CONTROL_OFFSET);
  });
});

describe('edgeCurve', () => {
  it('pushes each control point outward along its port direction', () => {
    const curve = edgeCurve({ x: 0, y: 0 }, 'right', { x: 200, y: 100 }, 'left');
    const offset = controlOffset({ x: 0, y: 0 }, { x: 200, y: 100 });
    expect(curve.c1).toEqual({ x: offset, y: 0 });
    expect(curve.c2).toEqual({ x: 200 - offset, y: 100 });
  });

  it('points vertical ports up and down', () => {
    const curve = edgeCurve({ x: 0, y: 0 }, 'bottom', { x: 0, y: 300 }, 'top');
    expect(curve.c1).toEqual({ x: 0, y: 150 });
    expect(curve.c2).toEqual({ x: 0, y: 150 });
  });

  it('collapses the second handle onto the pointer for a preview with no target port', () => {
    const curve = edgeCurve({ x: 0, y: 0 }, 'top', { x: 50, y: -200 }, null);
    expect(curve.c2).toEqual({ x: 50, y: -200 });
  });

  it('starts and ends exactly at the endpoints', () => {
    const curve = edgeCurve({ x: 3, y: 4 }, 'left', { x: 90, y: 7 }, 'top');
    expect(pointOnCurve(curve, 0)).toEqual({ x: 3, y: 4 });
    expect(pointOnCurve(curve, 1)).toEqual({ x: 90, y: 7 });
  });
});

describe('curveToPath', () => {
  it('produces an SVG cubic path rounded to two decimals', () => {
    expect(
      curveToPath({
        start: { x: 0, y: 0 },
        c1: { x: 1.23456, y: 2 },
        c2: { x: 3, y: 4.005 },
        end: { x: 5, y: 6 },
      }),
    ).toBe('M 0 0 C 1.23 2, 3 4.01, 5 6');
  });
});

describe('curveBounds', () => {
  it('includes the bulge of the curve beyond its endpoints', () => {
    // Endpoints are both at y = 0, but the curve peaks at y = 75 when t = 0.5.
    const bounds = curveBounds({
      start: { x: 0, y: 0 },
      c1: { x: 0, y: 100 },
      c2: { x: 100, y: 100 },
      end: { x: 100, y: 0 },
    });
    expect(bounds.x).toBeCloseTo(0);
    expect(bounds.y).toBeCloseTo(0);
    expect(bounds.width).toBeCloseTo(100);
    expect(bounds.height).toBeCloseTo(75);
  });

  it('is tighter than the control-point hull', () => {
    const bounds = curveBounds({
      start: { x: 0, y: 0 },
      c1: { x: 0, y: 100 },
      c2: { x: 100, y: 100 },
      end: { x: 100, y: 0 },
    });
    expect(bounds.height).toBeLessThan(100);
  });

  it('handles a straight line (no interior extrema)', () => {
    expect(
      curveBounds({
        start: { x: 10, y: 10 },
        c1: { x: 20, y: 20 },
        c2: { x: 30, y: 30 },
        end: { x: 40, y: 40 },
      }),
    ).toEqual({ x: 10, y: 10, width: 30, height: 30 });
  });
});
