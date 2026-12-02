import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/color';
import {
  CANVAS_BACKGROUNDS,
  NODE_TEXT_COLOR,
  PALETTE,
  PALETTE_COLORS,
  SELECTION_COLOR,
} from './palette';

describe('node palette accessibility', () => {
  it.each(PALETTE_COLORS)('label text on %s meets WCAG AA (4.5:1)', (color) => {
    expect(contrastRatio(NODE_TEXT_COLOR, PALETTE[color].fill)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(PALETTE_COLORS)(
    '%s outline is at least 3:1 against both light and dark canvases',
    (color) => {
      const { stroke } = PALETTE[color];
      expect(contrastRatio(stroke, CANVAS_BACKGROUNDS.light)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(stroke, CANVAS_BACKGROUNDS.dark)).toBeGreaterThanOrEqual(3);
    },
  );

  it('selection outline is at least 3:1 against both canvases', () => {
    expect(contrastRatio(SELECTION_COLOR, CANVAS_BACKGROUNDS.light)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(SELECTION_COLOR, CANVAS_BACKGROUNDS.dark)).toBeGreaterThanOrEqual(3);
  });
});
