import { memo, useEffect, useId, useState } from 'react';
import { arcLengthTable, pointAtFraction } from '../../geometry/arcLength';
import { curveToPath } from '../../geometry/bezier';
import { easeOutCubic, prefersReducedMotion } from '../../lib/animate';
import { edgeGeometry } from '../../model/doc';
import { SELECTION_COLOR } from '../../model/palette';
import { useDocumentStore } from '../../store/documentStore';
import type { FlowSchedule } from './flowSchedule';
import { PLAYBACK_FADE_MS, playbackStore, usePlaybackStore } from './playbackStore';

const PULSE_MS = 700;
const TRAIL = [0.03, 0.06, 0.09, 0.12];
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Drawn between the edge and node layers, so particles slide *under* node
 * bodies and halos sit behind them. Only mounted while a flow is playing;
 * the animation loop lives in FlowFrames and stops itself at the end.
 */
export const FlowOverlay = memo(function FlowOverlay() {
  const schedule = usePlaybackStore((s) => s.schedule);
  const startedAt = usePlaybackStore((s) => s.startedAt);
  if (!schedule) return null;
  // key: restart local frame state for each new playback
  return <FlowFrames key={startedAt} schedule={schedule} startedAt={startedAt} />;
});

function FlowFrames({ schedule, startedAt }: { schedule: FlowSchedule; startedAt: number }) {
  const doc = useDocumentStore((s) => s.doc);
  const [elapsed, setElapsed] = useState(0);
  const [reduced] = useState(prefersReducedMotion);
  const ids = useId();
  const glowId = `${ids}-glow`;
  const particleId = `${ids}-particle`;

  useEffect(() => {
    let handle = 0;
    const tick = () => {
      const now = performance.now() - startedAt;
      if (now > schedule.duration + PLAYBACK_FADE_MS) {
        playbackStore.getState().stop();
        return;
      }
      setElapsed(now);
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(handle);
    };
  }, [schedule, startedAt]);

  const fade =
    elapsed > schedule.duration ? 1 - clamp01((elapsed - schedule.duration) / PLAYBACK_FADE_MS) : 1;

  return (
    <g pointerEvents="none" opacity={fade} data-testid="flow-overlay">
      <defs>
        <filter id={glowId} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={particleId}>
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#c7d2fe" />
          <stop offset="100%" stopColor={SELECTION_COLOR} />
        </radialGradient>
      </defs>

      {[...schedule.reachedAt].map(([id, at]) => {
        const node = doc.nodes[id];
        if (!node || elapsed < at) return null;
        const since = elapsed - at;
        const pulse = reduced ? 1 : clamp01(since / PULSE_MS);
        const grow = 6 + (reduced ? 0 : 18 * easeOutCubic(pulse));
        return (
          <g key={id} data-flow-node={id}>
            <rect
              x={node.x - 6}
              y={node.y - 6}
              width={node.width + 12}
              height={node.height + 12}
              rx={16}
              fill={SELECTION_COLOR}
              opacity={0.16}
            />
            {pulse < 1 && (
              <rect
                x={node.x - grow}
                y={node.y - grow}
                width={node.width + grow * 2}
                height={node.height + grow * 2}
                rx={16 + grow / 2}
                fill="none"
                stroke={SELECTION_COLOR}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
                opacity={0.8 * (1 - pulse)}
              />
            )}
          </g>
        );
      })}

      {schedule.runs.map((run, index) => {
        if (elapsed < run.start) return null;
        const edge = doc.edges[run.edgeId];
        const curve = edge ? edgeGeometry(doc.nodes, edge) : null;
        if (!curve) return null;
        const progress = reduced ? 1 : clamp01((elapsed - run.start) / run.duration);
        const table = arcLengthTable(curve, 32);
        const head = pointAtFraction(curve, table, progress);
        return (
          <g key={`${run.edgeId}-${index}`} data-flow-edge={run.edgeId}>
            {/* pathLength=1 lets the dash offset express "fraction travelled". */}
            <path
              d={curveToPath(curve)}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - progress}
              fill="none"
              stroke={SELECTION_COLOR}
              strokeWidth={3}
              strokeLinecap="round"
              opacity={0.85}
            />
            {progress < 1 && (
              <g filter={`url(#${glowId})`} data-testid="flow-particle">
                {TRAIL.map((lag, i) => {
                  const p = pointAtFraction(curve, table, Math.max(0, progress - lag));
                  return (
                    <circle
                      key={lag}
                      cx={p.x}
                      cy={p.y}
                      r={5 - i}
                      fill={SELECTION_COLOR}
                      opacity={0.5 - i * 0.11}
                    />
                  );
                })}
                <circle cx={head.x} cy={head.y} r={6.5} fill={`url(#${particleId})`} />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
