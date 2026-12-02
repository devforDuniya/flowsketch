import { describe, expect, it } from 'vitest';
import { MAX_CANVAS_SIDE, pngScale } from './pngExport';

describe('pngScale', () => {
  it('renders at 2× for normal-sized diagrams', () => {
    expect(pngScale(800, 600)).toBe(2);
  });

  it('lowers the scale so the longest side stays within the canvas limit', () => {
    const scale = pngScale(6000, 1000);
    expect(scale).toBeCloseTo(MAX_CANVAS_SIDE / 6000);
    expect(6000 * scale).toBeLessThanOrEqual(MAX_CANVAS_SIDE);
  });

  it('never scales up past the preferred scale for tiny diagrams', () => {
    expect(pngScale(10, 10)).toBe(2);
  });
});
