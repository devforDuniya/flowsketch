import { motion, useReducedMotion } from 'framer-motion';
import { EDGE_COLOR, FLOW_COLOR, FLOW_GLOW, NODE_TEXT_COLOR, PALETTE } from '../model/palette';
import { shapeGeometry } from '../model/shapeGeometry';
import { useMediaQuery } from '../lib/useMediaQuery';
import { EDGE_STAGGER, HERO_NARROW, HERO_WIDE, NODE_STAGGER } from './heroGraph';

/**
 * The hero diagram draws itself: nodes spring into place along the flow,
 * edges trace in with pathLength, then glowing particles loop along the
 * curves (SVG <animateMotion>, no JS per frame). With reduced motion it
 * renders complete and still.
 */
export function HeroDiagram() {
  const reduceMotion = useReducedMotion() ?? false;
  // Phones get the same graph laid out top-to-bottom by the same engine.
  const narrow = useMediaQuery('(max-width: 639px)');
  const { viewBox, nodes, edges, nodeIndex, nodesDone, buildSeconds } = narrow
    ? HERO_NARROW
    : HERO_WIDE;
  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label="A flow diagram drawing itself: Idea, Sketch nodes, Connect, Looks right?, Tidy up, Play the flow, Export & share."
      key={narrow ? 'narrow' : 'wide'}
      className={`h-auto overflow-visible ${narrow ? 'mx-auto w-full max-w-sm' : 'w-full'}`}
    >
      <defs>
        <marker
          id="hero-arrow"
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
        <radialGradient id="hero-particle">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor={FLOW_GLOW} />
          <stop offset="100%" stopColor={FLOW_COLOR} />
        </radialGradient>
        <filter id="hero-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {edges.map((edge, i) => {
        const delay = nodesDone + i * EDGE_STAGGER;
        return (
          <g key={edge.id}>
            <motion.path
              d={edge.d}
              fill="none"
              stroke={EDGE_COLOR}
              strokeWidth={1.75}
              markerEnd="url(#hero-arrow)"
              initial={reduceMotion ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: { delay, duration: 0.7, ease: [0.4, 0, 0.2, 1] },
                opacity: { delay, duration: 0.1 },
              }}
            />
            {!reduceMotion && (
              <circle r={5} fill="url(#hero-particle)" filter="url(#hero-glow)" opacity={0}>
                <animate
                  attributeName="opacity"
                  values="0;1;1;0"
                  keyTimes="0;0.1;0.85;1"
                  dur="2.6s"
                  begin={`${buildSeconds + (nodeIndex.get(edge.source) ?? 0) * 0.35}s`}
                  repeatCount="indefinite"
                />
                <animateMotion
                  dur="2.6s"
                  begin={`${buildSeconds + (nodeIndex.get(edge.source) ?? 0) * 0.35}s`}
                  repeatCount="indefinite"
                  path={edge.d}
                />
              </circle>
            )}
          </g>
        );
      })}

      {nodes.map((node, i) => {
        const swatch = PALETTE[node.fill];
        const geometry = shapeGeometry(node.shape, node.width, node.height);
        const paint = { fill: swatch.fill, stroke: swatch.stroke, strokeWidth: 1.5 };
        return (
          <g key={node.id} transform={`translate(${node.x} ${node.y})`}>
            <motion.g
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.6, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: i * NODE_STAGGER, type: 'spring', stiffness: 260, damping: 18 }}
            >
              {geometry.kind === 'rect' && (
                <rect
                  width={geometry.width}
                  height={geometry.height}
                  rx={geometry.rx || undefined}
                  {...paint}
                />
              )}
              {geometry.kind === 'ellipse' && (
                <ellipse
                  cx={geometry.cx}
                  cy={geometry.cy}
                  rx={geometry.rx}
                  ry={geometry.ry}
                  {...paint}
                />
              )}
              {geometry.kind === 'polygon' && (
                <polygon points={geometry.points} strokeLinejoin="round" {...paint} />
              )}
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
      })}
    </svg>
  );
}
