/** Any element that dispatches pointer events (HTML or SVG). */
export type PointerTarget = Element & GlobalEventHandlers;

export interface PointerTrackHandlers {
  onMove: (event: PointerEvent) => void;
  /** `cancelled` is true for pointercancel (e.g. the OS took over the touch). */
  onEnd: (event: PointerEvent, cancelled: boolean) => void;
}

/**
 * Captures `pointerId` on `target` and routes its move/end events to the
 * handlers until the pointer is released. Pointer capture keeps events
 * coming even when the pointer leaves the element or the browser window.
 *
 * Returns `stop`, which ends tracking early without calling onEnd.
 */
let activeGestures = 0;

/** Marks <html data-gesture> while any gesture runs; CSS uses it to stop iframes capturing the pointer. */
function setGestureActive(delta: 1 | -1): void {
  activeGestures = Math.max(0, activeGestures + delta);
  if (activeGestures > 0) document.documentElement.dataset.gesture = '';
  else delete document.documentElement.dataset.gesture;
}

export function trackPointer(
  target: PointerTarget,
  pointerId: number,
  { onMove, onEnd }: PointerTrackHandlers,
): () => void {
  let active = true;

  const move = (event: PointerEvent) => {
    if (event.pointerId === pointerId) onMove(event);
  };
  const finish = (event: PointerEvent, cancelled: boolean) => {
    if (!active || event.pointerId !== pointerId) return;
    stop();
    onEnd(event, cancelled);
  };
  const up = (event: PointerEvent) => {
    finish(event, false);
  };
  const cancel = (event: PointerEvent) => {
    finish(event, true);
  };

  function stop() {
    if (!active) return;
    active = false;
    setGestureActive(-1);
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', up);
    target.removeEventListener('pointercancel', cancel);
    target.removeEventListener('lostpointercapture', up);
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
  }

  setGestureActive(1);
  target.setPointerCapture(pointerId);
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', cancel);
  // Capture can be lost without a pointerup (element removed, alt-tab); treat as release.
  target.addEventListener('lostpointercapture', up);
  return stop;
}
