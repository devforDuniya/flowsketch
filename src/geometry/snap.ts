import type { Point } from './types';

export const GRID_SIZE = 16;

export function snapToGrid(value: number, grid = GRID_SIZE): number {
  const snapped = Math.round(value / grid) * grid;
  // Math.round(-0.4) is -0; normalise so callers never see negative zero.
  return snapped === 0 ? 0 : snapped;
}

export function snapPoint(point: Point, grid = GRID_SIZE): Point {
  return { x: snapToGrid(point.x, grid), y: snapToGrid(point.y, grid) };
}
