export interface Box {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

export interface Placement {
  top: number;
  left: number;
  maxHeight: number;
}

/**
 * Where to put a popover next to its anchor so it stays fully on screen:
 * beside the anchor (to its right), slid up as far as needed to fit, and
 * never taller than the viewport minus margins (it scrolls instead).
 */
export function placeBeside(
  anchor: Box,
  popover: { width: number; height: number },
  viewport: { width: number; height: number },
  { gap = 12, margin = 12 } = {},
): Placement {
  const maxHeight = Math.max(0, viewport.height - margin * 2);
  const height = Math.min(popover.height, maxHeight);
  const top = Math.min(Math.max(anchor.top, margin), viewport.height - margin - height);
  const left = Math.min(
    anchor.right + gap,
    Math.max(margin, viewport.width - margin - popover.width),
  );
  return { top: Math.max(margin, top), left, maxHeight };
}
