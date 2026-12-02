import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { fitRectInViewport } from '../geometry/bounds';
import { IDENTITY_VIEWPORT } from '../geometry/transform';
import type { Point, Rect, Size, Viewport } from '../geometry/types';
import { zoomAtPoint } from '../geometry/zoom';

/**
 * Pan and zoom live apart from the document: they aren't undoable, aren't
 * saved, and change far more often. Keeping them separate means panning
 * never notifies document subscribers.
 */
export interface ViewportStore {
  viewport: Viewport;
  /** Canvas element size in CSS pixels, kept current by a ResizeObserver. */
  canvasSize: Size;
  setCanvasSize: (size: Size) => void;
  setViewport: (viewport: Viewport) => void;
  /** Moves the view by a screen-pixel delta. */
  panBy: (delta: Point) => void;
  /** Sets zoom keeping the world point under `anchor` (canvas pixels) fixed. */
  zoomAt: (anchor: Point, zoom: number) => void;
  /** Multiplies zoom around the canvas centre (toolbar buttons). */
  zoomBy: (factor: number) => void;
  /** Back to 100%, keeping the centre of the view where it is. */
  resetZoom: () => void;
  /** Frames the given world rect; with no content, returns to the default view. */
  fitToContent: (content: Rect | null) => void;
}

function centerOf(size: Size): Point {
  return { x: size.width / 2, y: size.height / 2 };
}

export function createViewportStore(initial: Viewport = IDENTITY_VIEWPORT) {
  return createStore<ViewportStore>()((set, get) => ({
    viewport: initial,
    canvasSize: { width: 0, height: 0 },

    setCanvasSize(size) {
      const current = get().canvasSize;
      if (current.width === size.width && current.height === size.height) return;
      set({ canvasSize: size });
    },

    setViewport(viewport) {
      set({ viewport });
    },

    panBy({ x, y }) {
      if (x === 0 && y === 0) return;
      set(({ viewport }) => ({ viewport: { ...viewport, x: viewport.x + x, y: viewport.y + y } }));
    },

    zoomAt(anchor, zoom) {
      const { viewport } = get();
      const next = zoomAtPoint(viewport, anchor, zoom);
      if (next !== viewport) set({ viewport: next });
    },

    zoomBy(factor) {
      const { viewport, canvasSize } = get();
      get().zoomAt(centerOf(canvasSize), viewport.zoom * factor);
    },

    resetZoom() {
      get().zoomAt(centerOf(get().canvasSize), 1);
    },

    fitToContent(content) {
      set({
        viewport: content ? fitRectInViewport(content, get().canvasSize) : IDENTITY_VIEWPORT,
      });
    },
  }));
}

export const viewportStore = createViewportStore();

export function useViewportStore<T>(selector: (state: ViewportStore) => T): T {
  return useStore(viewportStore, selector);
}
