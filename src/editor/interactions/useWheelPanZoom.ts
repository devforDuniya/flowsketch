import { useEffect, type RefObject } from 'react';
import { wheelZoomFactor } from '../../geometry/zoom';
import { viewportStore } from '../../store/viewportStore';
import { clientToCanvas } from '../canvas/canvasPoint';

const LINE_HEIGHT_PX = 16;

/** WebKit's non-standard trackpad pinch event (Safari on macOS). Not in TS's DOM lib. */
interface GestureEvent extends UIEvent {
  readonly scale: number;
  readonly clientX: number;
  readonly clientY: number;
}

function isGestureEvent(event: Event): event is GestureEvent {
  return 'scale' in event && typeof event.scale === 'number' && 'clientX' in event;
}

/**
 * Wheel handling:
 * - Ctrl/Cmd + wheel, and trackpad pinch (which browsers report as a wheel
 *   event with ctrlKey set), zoom around the cursor.
 * - Anything else pans: two-finger trackpad scroll in both axes, or a plain
 *   mouse wheel vertically (Shift + wheel horizontally on most systems).
 *
 * Safari doesn't send ctrl+wheel for trackpad pinch; it sends its own
 * gesturestart/gesturechange events with a cumulative `scale`, handled here
 * too. While such a gesture runs, ctrl+wheel is ignored in case a browser
 * sends both.
 *
 * Attached natively because React registers wheel listeners as passive,
 * and we must call preventDefault() to stop the browser scrolling or
 * zooming the page itself.
 */
export function useWheelPanZoom(ref: RefObject<Element | null>): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let gestureStartZoom: number | null = null;

    const onWheel = (event: Event) => {
      if (!(event instanceof WheelEvent)) return;
      event.preventDefault();
      if (gestureStartZoom !== null && event.ctrlKey) return;
      // Firefox can report wheel deltas in lines or pages instead of pixels.
      const scale =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? LINE_HEIGHT_PX
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? element.clientHeight
            : 1;
      const dx = event.deltaX * scale;
      const dy = event.deltaY * scale;
      const store = viewportStore.getState();

      if (event.ctrlKey || event.metaKey) {
        const anchor = clientToCanvas(element, event.clientX, event.clientY);
        store.zoomAt(anchor, store.viewport.zoom * wheelZoomFactor(dy));
      } else {
        store.panBy({ x: -dx, y: -dy });
      }
    };

    const onGestureStart = (event: Event) => {
      event.preventDefault();
      gestureStartZoom = viewportStore.getState().viewport.zoom;
    };
    const onGestureChange = (event: Event) => {
      if (!isGestureEvent(event) || gestureStartZoom === null) return;
      event.preventDefault();
      const anchor = clientToCanvas(element, event.clientX, event.clientY);
      viewportStore.getState().zoomAt(anchor, gestureStartZoom * event.scale);
    };
    const onGestureEnd = (event: Event) => {
      event.preventDefault();
      gestureStartZoom = null;
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('gesturestart', onGestureStart);
    element.addEventListener('gesturechange', onGestureChange);
    element.addEventListener('gestureend', onGestureEnd);
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('gesturestart', onGestureStart);
      element.removeEventListener('gesturechange', onGestureChange);
      element.removeEventListener('gestureend', onGestureEnd);
    };
  }, [ref]);
}
