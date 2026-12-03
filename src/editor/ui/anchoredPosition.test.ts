import { describe, expect, it } from 'vitest';
import { placeBeside } from './anchoredPosition';

const viewport = { width: 1200, height: 700 };
const anchor = { top: 300, left: 20, right: 56, bottom: 336 };

describe('placeBeside', () => {
  it('opens to the right of the anchor, aligned with its top, when it fits', () => {
    expect(placeBeside(anchor, { width: 320, height: 200 }, viewport)).toEqual({
      top: 300,
      left: 68,
      maxHeight: 676,
    });
  });

  it('slides up so a tall popover still ends inside the viewport', () => {
    const placement = placeBeside(anchor, { width: 320, height: 600 }, viewport);
    expect(placement.top + 600).toBeLessThanOrEqual(700 - 12);
    expect(placement.top).toBe(88);
  });

  it('caps the height at the viewport so taller content scrolls instead of overflowing', () => {
    const placement = placeBeside(anchor, { width: 320, height: 2000 }, viewport);
    expect(placement).toMatchObject({ top: 12, maxHeight: 676 });
  });

  it('keeps the popover inside a narrow viewport horizontally', () => {
    const placement = placeBeside(anchor, { width: 320, height: 200 }, { width: 360, height: 700 });
    expect(placement.left + 320).toBeLessThanOrEqual(360 - 12);
  });
});
