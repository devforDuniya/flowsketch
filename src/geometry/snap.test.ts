import { describe, expect, it } from 'vitest';
import { GRID_SIZE, snapPoint, snapToGrid } from './snap';

describe('snapToGrid', () => {
  it('uses a 16px grid by default', () => {
    expect(GRID_SIZE).toBe(16);
  });

  it('rounds to the nearest grid line', () => {
    expect(snapToGrid(7)).toBe(0);
    expect(snapToGrid(8)).toBe(16);
    expect(snapToGrid(23.9)).toBe(16);
    expect(snapToGrid(24)).toBe(32);
  });

  it('snaps negative values and never returns negative zero', () => {
    expect(snapToGrid(-9)).toBe(-16);
    expect(Object.is(snapToGrid(-3), 0)).toBe(true);
  });

  it('snaps both axes of a point', () => {
    expect(snapPoint({ x: 30, y: -30 })).toEqual({ x: 32, y: -32 });
  });
});
