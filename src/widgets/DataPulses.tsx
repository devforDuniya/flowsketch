import { FLOW_COLOR, FLOW_GLOW } from '../model/palette';
import { memo, useEffect, useMemo, useState } from 'react';
import { arcLengthTable, pointAtFraction } from '../geometry/arcLength';
import { easeInOutCubic, prefersReducedMotion } from '../lib/animate';
import { edgeGeometry } from '../model/doc';
import { useDocumentStore } from '../store/documentStore';
import { widgetRuntime } from './instance';
import { useTimeline } from './timelineHooks';
import { PULSE_MS, useRuntime } from './runtime';
import { ValueBadge } from './ValueBadge';

/**
 * Every value that travels a wire is drawn as a glowing particle carrying a
 * label with the value, moving along the Bézier at constant speed (arc-length
 * parameterised). The animation loop runs only while pulses are in flight.
 * With reduced motion, nothing moves: the wire's value badge still updates.
 */
export const DataPulses = memo(function DataPulses() {
  const livePulses = useRuntime(widgetRuntime, (s) => s.pulses);
  // Values replayed from the flow timeline travel the same way.
  const replayPulses = useTimeline((s) => s.pulses);
  const pulses = useMemo(
    () => (replayPulses.length === 0 ? livePulses : [...livePulses, ...replayPulses]),
    [livePulses, replayPulses],
  );
  const doc = useDocumentStore((s) => s.doc);
  const [now, setNow] = useState(() => performance.now());
  const [reduced] = useState(prefersReducedMotion);

  const active = pulses.some((pulse) => now - pulse.at < PULSE_MS);
  useEffect(() => {
    if (pulses.length === 0) return;
    let frame = 0;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (pulses.some((pulse) => t - pulse.at < PULSE_MS)) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [pulses]);

  if (reduced || !active) return null;
  return (
    <g pointerEvents="none" data-testid="data-pulses">
      <defs>
        <filter id="fs-pulse-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id="fs-pulse-core">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor={FLOW_GLOW} />
          <stop offset="100%" stopColor={FLOW_COLOR} />
        </radialGradient>
      </defs>
      {pulses.map((pulse) => {
        const progress = (now - pulse.at) / PULSE_MS;
        if (progress < 0 || progress >= 1) return null;
        const edge = doc.edges[pulse.edgeId];
        const curve = edge ? edgeGeometry(doc.nodes, edge) : null;
        if (!curve) return null;
        const table = arcLengthTable(curve, 32);
        const eased = easeInOutCubic(progress);
        const head = pointAtFraction(curve, table, eased);
        const trail = [0.04, 0.08, 0.12].map((lag) =>
          pointAtFraction(curve, table, Math.max(0, eased - lag)),
        );
        return (
          <g key={pulse.key} data-pulse-edge={pulse.edgeId}>
            {trail.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={5 - i * 1.2}
                fill={FLOW_COLOR}
                opacity={0.45 - i * 0.12}
              />
            ))}
            <circle
              cx={head.x}
              cy={head.y}
              r={7}
              fill="url(#fs-pulse-core)"
              filter="url(#fs-pulse-glow)"
            />
            <ValueBadge x={head.x} y={head.y - 22} value={pulse.value} emphasis />
          </g>
        );
      })}
    </g>
  );
});
