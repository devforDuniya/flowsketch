import type { Size } from '../../geometry/types';

/**
 * Screen space taken by the floating editor chrome, for framing content
 * where it's actually visible: the toolbar on top, the studio rail on the
 * left, and (from the sm breakpoint, where it docks to the side) the
 * properties panel on the right. Below sm the toolbar and studio tools stack
 * at the top and the panel is a bottom sheet.
 */
export function chromeInsets(canvas: Size) {
  const wide = canvas.width >= 640;
  // Below sm the toolbar wraps onto two rows with the studio row under it.
  return wide
    ? { top: 72, left: 72, right: 288, bottom: 0 }
    : { top: 170, left: 0, right: 0, bottom: 160 };
}
