import { describe, expect, it } from 'vitest';
import { contrastRatio, relativeLuminance } from './color';

describe('contrastRatio', () => {
  it('is 21:1 for black on white', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
  });

  it('is 1:1 for identical colours', () => {
    expect(contrastRatio('#336699', '#336699')).toBe(1);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#2563eb', '#ffffff')).toBe(contrastRatio('#ffffff', '#2563eb'));
  });

  it('rejects colours that are not #rrggbb', () => {
    expect(() => relativeLuminance('red')).toThrow(/#rrggbb/);
  });
});
