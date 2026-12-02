import { memo, useId } from 'react';
import { GRID_SIZE } from '../../geometry/snap';
import { useViewportStore } from '../../store/viewportStore';

/** Dots closer than this (in screen px) turn into visual noise, so spacing doubles below it. */
const MIN_SCREEN_GAP = 12;

/**
 * Dot grid drawn in screen space with an SVG <pattern>. The tile size is the
 * grid spacing times zoom, and the pattern origin is the viewport offset, so
 * dots line up exactly with world grid lines (and the snap positions) at any
 * pan or zoom. One <rect> regardless of canvas size.
 */
export const DotGrid = memo(function DotGrid() {
  const viewport = useViewportStore((s) => s.viewport);
  const patternId = useId();

  let gap = GRID_SIZE * viewport.zoom;
  while (gap < MIN_SCREEN_GAP) gap *= 2;
  const radius = Math.min(1.5, Math.max(0.75, viewport.zoom));

  return (
    <>
      <defs>
        <pattern
          id={patternId}
          width={gap}
          height={gap}
          x={viewport.x}
          y={viewport.y}
          patternUnits="userSpaceOnUse"
        >
          {/* A dot at the tile's corner; the four tiles meeting there each draw a quarter. */}
          <circle cx={0} cy={0} r={radius} className="fill-slate-300 dark:fill-slate-700" />
          <circle cx={gap} cy={0} r={radius} className="fill-slate-300 dark:fill-slate-700" />
          <circle cx={0} cy={gap} r={radius} className="fill-slate-300 dark:fill-slate-700" />
          <circle cx={gap} cy={gap} r={radius} className="fill-slate-300 dark:fill-slate-700" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} pointerEvents="none" />
    </>
  );
});
