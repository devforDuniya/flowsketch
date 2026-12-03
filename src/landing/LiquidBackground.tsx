import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useEffect } from 'react';

const BLOBS = [
  {
    className: 'bg-ember-400 dark:bg-ember-700',
    size: 'size-[38rem]',
    left: '-8%',
    top: '-12%',
    drift: [0, 60, -30, 0],
    depth: 30,
  },
  {
    className: 'bg-saffron-300 dark:bg-saffron-800',
    size: 'size-[30rem]',
    left: '55%',
    top: '-6%',
    drift: [0, -50, 40, 0],
    depth: -24,
  },
  {
    className: 'bg-lagoon-300 dark:bg-lagoon-700',
    size: 'size-[28rem]',
    left: '30%',
    top: '40%',
    drift: [0, 40, -50, 0],
    depth: 18,
  },
];

/**
 * "Liquid" backdrop: large blurred colour fields drifting slowly, with a
 * gentle parallax toward the pointer, under a faint dot grid that echoes the
 * editor canvas. Purely decorative (aria-hidden), and still when the user
 * prefers reduced motion.
 */
export function LiquidBackground() {
  const reduceMotion = useReducedMotion() ?? false;
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 40, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 40, damping: 20 });

  useEffect(() => {
    if (reduceMotion) return;
    const onMove = (event: PointerEvent) => {
      pointerX.set(event.clientX / window.innerWidth - 0.5);
      pointerY.set(event.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
    };
  }, [reduceMotion, pointerX, pointerY]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {BLOBS.map((blob) => (
        <Blob key={blob.left} {...blob} x={smoothX} y={smoothY} still={reduceMotion} />
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(circle,rgb(125_116_104/0.25)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] bg-[size:24px_24px]" />
    </div>
  );
}

function Blob({
  className,
  size,
  left,
  top,
  drift,
  depth,
  x,
  y,
  still,
}: (typeof BLOBS)[number] & {
  x: ReturnType<typeof useSpring>;
  y: ReturnType<typeof useSpring>;
  still: boolean;
}) {
  const parallaxX = useTransform(x, (v) => v * depth);
  const parallaxY = useTransform(y, (v) => v * depth);
  return (
    <motion.div className="absolute" style={{ left, top, x: parallaxX, y: parallaxY }}>
      <motion.div
        className={`rounded-full opacity-40 blur-[90px] dark:opacity-30 ${className} ${size}`}
        animate={
          still ? undefined : { x: drift, y: drift.map((d) => -d * 0.6), scale: [1, 1.08, 0.96, 1] }
        }
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.div>
  );
}
