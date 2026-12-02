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
      fill="#4f46e5"
      fillOpacity={0.08}
      stroke="#4f46e5"
      strokeWidth={1}
      strokeDasharray="4 3"
      vectorEffect="non-scaling-stroke"
      pointerEvents="none"
    />
  );
}
