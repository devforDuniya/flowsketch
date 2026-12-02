import { SELECTION_COLOR } from '../../model/palette';
import { useUiStore } from '../../store/uiStore';

export function Marquee() {
  const rect = useUiStore((s) => s.marquee);
  if (!rect) return null;
  return (
    <rect
      data-testid="marquee"
      x={rect.x}
      y={rect.y}
      width={rect.width}
      height={rect.height}
      fill={SELECTION_COLOR}
      fillOpacity={0.08}
      stroke={SELECTION_COLOR}
      strokeWidth={1}
      strokeDasharray="4 3"
      vectorEffect="non-scaling-stroke"
      pointerEvents="none"
    />
  );
}
