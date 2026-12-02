import type { Size } from '../../geometry/types';

/**
 * Screen space taken by the floating editor chrome, for framing content
 * where it's actually visible: the toolbar on top, the studio rail on the
 * left, and (from the sm breakpoint, where it docks to the side) the
 * properties panel on the right. Below sm the panel is a bottom sheet.
 */
export function chromeInsets(canvas: Size) {
  const wide = canvas.width >= 640;
  return { top: 72, left: 72, right: wide ? 288 : 0, bottom: wide ? 0 : 160 };
}
