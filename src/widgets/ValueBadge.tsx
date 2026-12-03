import { FLOW_COLOR } from '../model/palette';
import { previewValue, type WidgetValue } from './protocol';

/** A small pill with a value, drawn in SVG (scales with the canvas). Width is estimated from the text. */
export function ValueBadge({
  x,
  y,
  value,
  emphasis = false,
  maxLength = 18,
}: {
  x: number;
  y: number;
  value: WidgetValue;
  emphasis?: boolean;
  /** Resting badges sit mid-wire and stay short; travelling ones can say more. */
  maxLength?: number;
}) {
  const text = previewValue(value, maxLength);
  const width = Math.max(24, text.length * 6.6 + 14);
  return (
    <g transform={`translate(${x - width / 2} ${y - 11})`} pointerEvents="none">
      <rect
        width={width}
        height={22}
        rx={11}
        fill={emphasis ? FLOW_COLOR : 'white'}
        stroke={FLOW_COLOR}
        strokeWidth={1.25}
        filter={emphasis ? 'url(#fs-pulse-glow)' : undefined}
      />
      <text
        x={width / 2}
        y={11}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={11}
        fontWeight={600}
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={emphasis ? 'white' : '#136159'}
      >
        {text}
      </text>
    </g>
  );
}
