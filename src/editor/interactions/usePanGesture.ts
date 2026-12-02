import { useCallback, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { trackPointer, type PointerTarget } from './trackPointer';

const MIDDLE_BUTTON = 1;

/**
 * Drag-to-pan with the middle mouse button, or with the left button while
 * Space is held. `startPan` returns true when it took the event, so the
 * caller knows not to treat it as a click on empty space.
 */
export function usePanGesture() {
  const [isPanning, setIsPanning] = useState(false);

  const startPan = useCallback((event: ReactPointerEvent<PointerTarget>): boolean => {
    const wantsPan =
      event.button === MIDDLE_BUTTON || (event.button === 0 && uiStore.getState().spaceHeld);
    if (!wantsPan) return false;

    event.preventDefault();
    let last = { x: event.clientX, y: event.clientY };
    setIsPanning(true);
    trackPointer(event.currentTarget, event.pointerId, {
      onMove(e) {
        viewportStore.getState().panBy({ x: e.clientX - last.x, y: e.clientY - last.y });
        last = { x: e.clientX, y: e.clientY };
      },
      onEnd() {
        setIsPanning(false);
      },
    });
    return true;
  }, []);

  return { isPanning, startPan };
}
