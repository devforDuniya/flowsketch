import { describe, expect, it } from 'vitest';
import { arcLengthTable, pointAtFraction, tAtDistance } from './arcLength';
import { pointOnCurve, type CubicBezier } from './bezier';

const line: CubicBezier = {
  start: { x: 0, y: 0 },
  c1: { x: 100, y: 0 },
  c2: { x: 200, y: 0 },
  end: { x: 300, y: 0 },
};

// Control points bunched near the start: by t, the curve races through the end.
const uneven: CubicBezier = {
  start: { x: 0, y: 0 },
  c1: { x: 0, y: 0 },
  c2: { x: 0, y: 0 },
  end: { x: 300, y: 0 },
};

describe('arc length', () => {
  it('measures a straight curve as the distance between its ends', () => {
    expect(arcLengthTable(line).total).toBeCloseTo(300, 6);
  });

  it('measures a quarter-circle-like curve close to its true length', () => {
    // Standard cubic approximation of a quarter circle of radius 100 (length ≈ 157.08).
    const k = 0.5523 * 100;
    const arc: CubicBezier = {
      start: { x: 100, y: 0 },
      c1: { x: 100, y: k },
      c2: { x: k, y: 100 },
      end: { x: 0, y: 100 },
    };
    expect(arcLengthTable(arc, 96).total).toBeCloseTo((Math.PI * 100) / 2, 0);
  });

  it('maps distance back to t at the ends and beyond', () => {
    const table = arcLengthTable(line);
    expect(tAtDistance(table, -5)).toBe(0);
    expect(tAtDistance(table, 0)).toBe(0);
    expect(tAtDistance(table, 300)).toBe(1);
    expect(tAtDistance(table, 999)).toBe(1);
  });

  it('moves at constant speed by length even where t does not', () => {
    const table = arcLengthTable(uneven, 200);
    // Halfway by t is NOT halfway along the line…
    expect(pointOnCurve(uneven, 0.5).x).toBeLessThan(60);
    // …but halfway by length is.
    expect(pointAtFraction(uneven, table, 0.5).x).toBeCloseTo(150, 0);
    expect(pointAtFraction(uneven, table, 0.25).x).toBeCloseTo(75, 0);
  });
});
