import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { themeStore } from '../../app/themeStore';
import { centerViewportOn, minimapToWorld } from '../../geometry/minimap';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { clientToCanvas } from '../canvas/canvasPoint';
import { trackPointer } from '../interactions/trackPointer';
import { GLASS_SURFACE } from './glass';
import { currentFrame, drawMinimap, MINIMAP_SIZE } from './minimapDraw';

/**
 * Overview of the whole diagram drawn on a <canvas>, with the visible area
 * outlined. Click or drag on it to move the view.
 *
 * Redraws are event-driven, not a loop: store subscriptions request a single
 * animation frame, and any number of changes before that frame coalesce
 * into one draw. When nothing changes, nothing runs.
 */
export function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let frameRequest = 0;
    const schedule = () => {
      if (frameRequest !== 0) return;
      frameRequest = requestAnimationFrame(() => {
        frameRequest = 0;
        drawMinimap(canvas, context);
      });
    };
    schedule();

    const unsubscribers = [
      documentStore.subscribe((state, previous) => {
        if (state.doc !== previous.doc) schedule();
      }),
      viewportStore.subscribe((state, previous) => {
        if (state.viewport !== previous.viewport || state.canvasSize !== previous.canvasSize) {
          schedule();
        }
      }),
      uiStore.subscribe((state, previous) => {
        if (state.selectedNodeIds !== previous.selectedNodeIds) schedule();
      }),
      themeStore.subscribe(schedule),
    ];

    // devicePixelRatio changes when the window moves to a display with a
    // different density; a media query on the current ratio fires once then.
    let dprQuery: MediaQueryList | null = null;
    const watchPixelRatio = () => {
      dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      dprQuery.addEventListener('change', onPixelRatioChange, { once: true });
    };
    const onPixelRatioChange = () => {
      schedule();
      watchPixelRatio();
    };
    watchPixelRatio();

    return () => {
      cancelAnimationFrame(frameRequest);
      for (const unsubscribe of unsubscribers) unsubscribe();
      dprQuery?.removeEventListener('change', onPixelRatioChange);
    };
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const element = event.currentTarget;
    // Freeze the mapping for the whole drag. The map includes the viewport,
    // so it rescales as the view moves; using a live frame would shift the
    // map under the pointer and feed back into the drag.
    const frame = currentFrame();
    const moveTo = (clientX: number, clientY: number) => {
      const world = minimapToWorld(clientToCanvas(element, clientX, clientY), frame);
      const { viewport, canvasSize, setViewport } = viewportStore.getState();
      setViewport(centerViewportOn(world, viewport, canvasSize));
    };
    moveTo(event.clientX, event.clientY);
    trackPointer(element, event.pointerId, {
      onMove(e) {
        moveTo(e.clientX, e.clientY);
      },
      onEnd() {
        // Nothing to clean up: the viewport isn't part of undo history.
      },
    });
  };

  return (
    <div
      className={`pointer-events-auto absolute right-4 bottom-4 hidden overflow-hidden rounded-xl sm:block ${GLASS_SURFACE}`}
    >
      <canvas
        ref={canvasRef}
        data-testid="minimap"
        role="img"
        aria-label="Minimap of the whole diagram. Click or drag to move the view."
        className="block cursor-pointer touch-none"
        style={{ width: MINIMAP_SIZE.width, height: MINIMAP_SIZE.height }}
        onPointerDown={onPointerDown}
      />
    </div>
  );
}
