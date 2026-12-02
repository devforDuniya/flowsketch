import { pointOnCurve, type CubicBezier } from './bezier';
import type { Point } from './types';

/**
 * Cumulative curve length sampled at evenly spaced t values. A cubic Bézier's
 * parameter t is not proportional to distance (points bunch up where the
 * curve bends), so animating by t makes things speed up and slow down. This
 * table lets us go from "distance travelled" back to t for constant speed.
 */
export interface ArcLengthTable {
  /** lengths[i] = curve length from t = 0 to t = i / (lengths.length - 1). */
  lengths: number[];
  total: number;
}

export function arcLengthTable(curve: CubicBezier, samples = 48): ArcLengthTable {
  const lengths = [0];
  let previous = pointOnCurve(curve, 0);
  let total = 0;
  for (let i = 1; i <= samples; i++) {
    const point = pointOnCurve(curve, i / samples);
    total += Math.hypot(point.x - previous.x, point.y - previous.y);
    lengths.push(total);
    previous = point;
  }
  return { lengths, total };
}

/** The t at which the curve has covered `distance`, by binary search plus linear interpolation. */
export function tAtDistance(table: ArcLengthTable, distance: number): number {
  const { lengths, total } = table;
  const segments = lengths.length - 1;
  if (distance <= 0 || total === 0) return 0;
  if (distance >= total) return 1;
  let low = 0;
  let high = segments;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if ((lengths[mid] ?? 0) < distance) low = mid;
    else high = mid;
  }
  const start = lengths[low] ?? 0;
  const end = lengths[high] ?? start;
  const fraction = end === start ? 0 : (distance - start) / (end - start);
  return (low + fraction) / segments;
}

/** Point a given fraction of the way along the curve *by length* (constant speed). */
export function pointAtFraction(
  curve: CubicBezier,
  table: ArcLengthTable,
  fraction: number,
): Point {
  return pointOnCurve(curve, tAtDistance(table, fraction * table.total));
}
