import { useEffect, type RefObject } from 'react';
import { wheelZoomFactor } from '../../geometry/zoom';
import { viewportStore } from '../../store/viewportStore';
import { clientToCanvas } from '../canvas/canvasPoint';

const LINE_HEIGHT_PX = 16;

/**
 * Wheel handling:
 * - Ctrl/Cmd + wheel, and trackpad pinch (which browsers report as a wheel
 *   event with ctrlKey set), zoom around the cursor.
 * - Anything else pans: two-finger trackpad scroll in both axes, or a plain
 *   mouse wheel vertically (Shift + wheel horizontally on most systems).
 *
 * Attached natively because React registers wheel listeners as passive,
 * and we must call preventDefault() to stop the browser scrolling or
 * zooming the page itself.
 */
export function useWheelPanZoom(ref: RefObject<Element | null>): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const onWheel = (event: Event) => {
      if (!(event instanceof WheelEvent)) return;
      event.preventDefault();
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

    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', onWheel);
    };
  }, [ref]);
}
