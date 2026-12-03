import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { useRef, useState } from 'react';
import { arcLengthTable, pointAtFraction } from '../geometry/arcLength';
import { curveToPath, edgeCurve, portPosition, type CubicBezier } from '../geometry/bezier';
import type { Rect } from '../geometry/types';
import {
  EDGE_COLOR,
  FLOW_COLOR,
  FLOW_GLOW,
  NODE_TEXT_COLOR,
  PALETTE,
  type PaletteColor,
} from '../model/palette';

const STEPS = [
  {
    title: 'Sketch',
    body: 'Double-click anywhere to drop a node, or start from a template. Drag to move, with optional 16px snapping.',
  },
  {
    title: 'Connect',
    body: 'Drag from a port to another node. Edges are cubic Béziers whose handles follow each port’s direction.',
  },
  {
    title: 'Play',
    body: 'Press P and a particle travels the flow at constant speed, node by node, in dependency order.',
  },
];

const NODES: (Rect & { label: string; fill: PaletteColor })[] = [
  { x: 0, y: 70, width: 140, height: 60, label: 'Request', fill: 'blue' },
  { x: 220, y: 0, width: 140, height: 60, label: 'Validate', fill: 'purple' },
  { x: 220, y: 140, width: 140, height: 60, label: 'Respond', fill: 'green' },
];

const [n0, n1, n2] = NODES as [(typeof NODES)[0], (typeof NODES)[0], (typeof NODES)[0]];
const CURVES: CubicBezier[] = [
  edgeCurve(portPosition(n0, 'right'), 'right', portPosition(n1, 'left'), 'left'),
  edgeCurve(portPosition(n1, 'bottom'), 'bottom', portPosition(n2, 'top'), 'top'),
];
const TABLES = CURVES.map((curve) => arcLengthTable(curve));

/** Scroll progress (0–1) windows for each stage of the scrubbed animation. */
const NODE_WINDOWS: [number, number][] = [
  [0.04, 0.12],
  [0.12, 0.2],
  [0.2, 0.28],
];
const EDGE_WINDOWS: [number, number][] = [
  [0.38, 0.5],
  [0.5, 0.62],
];
const PARTICLE_WINDOWS: [number, number][] = [
  [0.7, 0.82],
  [0.82, 0.94],
];

function ScrubNode({
  node,
  window,
  progress,
}: {
  node: (typeof NODES)[0];
  window: [number, number];
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, window, [0, 1]);
  const scale = useTransform(progress, window, [0.7, 1]);
  const swatch = PALETTE[node.fill];
  return (
    <g transform={`translate(${node.x} ${node.y})`}>
      <motion.g style={{ opacity, scale, transformBox: 'fill-box', transformOrigin: 'center' }}>
        <rect
          width={node.width}
          height={node.height}
          rx={12}
          fill={swatch.fill}
          stroke={swatch.stroke}
          strokeWidth={1.5}
        />
        <text
          x={node.width / 2}
          y={node.height / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={14}
          fill={NODE_TEXT_COLOR}
        >
          {node.label}
        </text>
      </motion.g>
    </g>
  );
}

function ScrubEdge({
  curve,
  window,
  progress,
}: {
  curve: CubicBezier;
  window: [number, number];
  progress: MotionValue<number>;
}) {
  const pathLength = useTransform(progress, window, [0, 1]);
  const opacity = useTransform(progress, [window[0], window[0] + 0.01], [0, 1]);
  return (
    <motion.path
      d={curveToPath(curve)}
      fill="none"
      stroke={EDGE_COLOR}
      strokeWidth={1.75}
      markerEnd="url(#how-arrow)"
      style={{ pathLength, opacity }}
    />
  );
}

/** A particle scrubbed along a curve by scroll, at constant speed (arc-length table). */
function ScrubParticle({
  index,
  window,
  progress,
}: {
  index: number;
  window: [number, number];
  progress: MotionValue<number>;
}) {
  const curve = CURVES[index];
  const table = TABLES[index];
  const fraction = useTransform(progress, window, [0, 1]);
  const cx = useTransform(fraction, (f) =>
    curve && table ? pointAtFraction(curve, table, f).x : 0,
  );
  const cy = useTransform(fraction, (f) =>
    curve && table ? pointAtFraction(curve, table, f).y : 0,
  );
  const opacity = useTransform(
    progress,
    [window[0] - 0.005, window[0], window[1], window[1] + 0.005],
    [0, 1, 1, 0],
  );
  return (
    <motion.circle
      r={7}
      fill="url(#how-particle)"
      filter="url(#how-glow)"
      style={{ cx, cy, opacity }}
    />
  );
}

function Defs() {
  return (
    <defs>
      <marker
        id="how-arrow"
        viewBox="0 0 10 10"
        refX={10}
        refY={5}
        markerWidth={6}
        markerHeight={6}
        markerUnits="strokeWidth"
        orient="auto-start-reverse"
      >
        <path d="M 0 0 L 10 5 L 0 10 z" fill={EDGE_COLOR} />
      </marker>
      <radialGradient id="how-particle">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor={FLOW_GLOW} />
        <stop offset="100%" stopColor={FLOW_COLOR} />
      </radialGradient>
      <filter id="how-glow" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

function StaticDiagram() {
  return (
    <svg
      viewBox="-20 -20 400 240"
      role="img"
      aria-label="Request connects to Validate, which connects to Respond."
      className="w-full"
    >
      <Defs />
      {CURVES.map((curve, i) => (
        <path
          key={i}
          d={curveToPath(curve)}
          fill="none"
          stroke={EDGE_COLOR}
          strokeWidth={1.75}
          markerEnd="url(#how-arrow)"
        />
      ))}
      {NODES.map((node) => (
        <g key={node.label} transform={`translate(${node.x} ${node.y})`}>
          <rect
            width={node.width}
            height={node.height}
            rx={12}
            fill={PALETTE[node.fill].fill}
            stroke={PALETTE[node.fill].stroke}
            strokeWidth={1.5}
          />
          <text
            x={node.width / 2}
            y={node.height / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={14}
            fill={NODE_TEXT_COLOR}
          >
            {node.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function StepList({ active }: { active: number | null }) {
  return (
    <ol className="flex flex-col gap-8">
      {STEPS.map((step, i) => {
        const current = active === null || active === i;
        return (
          <li
            key={step.title}
            aria-current={active === i ? 'step' : undefined}
            className={`transition-opacity duration-300 ${current ? 'opacity-100' : 'opacity-40'}`}
          >
            <p className="mb-1 text-sm font-semibold text-ember-600 dark:text-ember-400">
              Step {i + 1}
            </p>
            <h3 className="mb-2 text-2xl font-semibold tracking-tight">{step.title}</h3>
            <p className="max-w-sm text-ink-600 dark:text-ink-300">{step.body}</p>
          </li>
        );
      })}
    </ol>
  );
}

const panel =
  'rounded-3xl border border-white/60 bg-white/60 p-6 shadow-xl shadow-ink-900/5 backdrop-blur-2xl dark:border-white/10 dark:bg-ink-900/50 reduced-transparency:bg-white dark:reduced-transparency:bg-ink-900';

/**
 * Scroll-scrubbed walkthrough: a tall section with a sticky stage whose
 * diagram is driven by scroll progress (nodes appear → edges draw → a
 * particle travels). Reduced motion gets the finished diagram, no scrubbing.
 */
export function HowItWorks() {
  const reduceMotion = useReducedMotion() ?? false;
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    setActive(p < 0.34 ? 0 : p < 0.66 ? 1 : 2);
  });

  const heading = (
    <div className="mb-10 max-w-2xl">
      <h2 id="how-it-works-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
        From sketch to a flow you can watch
      </h2>
      <p className="mt-3 text-ink-600 dark:text-ink-300">Three steps, all on one canvas.</p>
    </div>
  );

  if (reduceMotion) {
    return (
      <section
        ref={ref}
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="mx-auto max-w-6xl px-6 py-24"
      >
        {heading}
        <div className="grid items-center gap-10 md:grid-cols-2">
          <StepList active={null} />
          <div className={panel}>
            <StaticDiagram />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={ref}
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative h-[280vh]"
    >
      <div className="sticky top-0 flex h-screen items-center pt-20">
        <div className="mx-auto w-full max-w-6xl px-6">
          {heading}
          <div className="grid items-center gap-10 md:grid-cols-2">
            <StepList active={active} />
            <div className={panel}>
              <svg
                viewBox="-20 -20 400 240"
                role="img"
                aria-label="Request connects to Validate, which connects to Respond; a particle travels along the flow."
                className="w-full overflow-visible"
              >
                <Defs />
                {CURVES.map((curve, i) => (
                  <ScrubEdge
                    key={i}
                    curve={curve}
                    window={EDGE_WINDOWS[i] ?? [0, 1]}
                    progress={scrollYProgress}
                  />
                ))}
                {NODES.map((node, i) => (
                  <ScrubNode
                    key={node.label}
                    node={node}
                    window={NODE_WINDOWS[i] ?? [0, 1]}
                    progress={scrollYProgress}
                  />
                ))}
                {PARTICLE_WINDOWS.map((window, i) => (
                  <ScrubParticle key={i} index={i} window={window} progress={scrollYProgress} />
                ))}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
