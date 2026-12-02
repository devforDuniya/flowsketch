export type Easing = (t: number) => number;

/** Slow start, fast middle, slow end: reads as "settling" for layout moves. */
export const easeInOutCubic: Easing = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Fast start, gentle stop: good for things arriving (pops, draws). */
export const easeOutCubic: Easing = (t) => 1 - (1 - t) ** 3;

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface AnimateOptions {
  duration: number;
  /** Called every frame with eased progress in [0, 1]. */
  onFrame: (progress: number) => void;
  onComplete?: () => void;
  easing?: Easing;
  /** Injectable clock and frame scheduler, for tests. */
  now?: () => number;
  requestFrame?: (callback: FrameRequestCallback) => number;
  cancelFrame?: (handle: number) => void;
}

/**
 * Minimal requestAnimationFrame tween. Time-based (not frame-counted), so it
 * finishes on schedule even if frames drop. Returns `finish`, which jumps to
 * the end immediately: one last onFrame(1), then onComplete. Calling it more
 * than once, or after completion, does nothing.
 */
export function animate({
  duration,
  onFrame,
  onComplete,
  easing = easeInOutCubic,
  now = () => performance.now(),
  requestFrame = (callback) => requestAnimationFrame(callback),
  cancelFrame = (handle) => {
    cancelAnimationFrame(handle);
  },
}: AnimateOptions): () => void {
  const start = now();
  let handle = 0;
  let done = false;

  const complete = () => {
    if (done) return;
    done = true;
    cancelFrame(handle);
    onFrame(1);
    onComplete?.();
  };

  const tick = () => {
    const raw = duration <= 0 ? 1 : Math.min(1, (now() - start) / duration);
    if (raw >= 1) {
      complete();
      return;
    }
    onFrame(easing(raw));
    handle = requestFrame(tick);
  };
  handle = requestFrame(tick);
  return complete;
}

/** Whether the user asked the OS to minimise motion. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
