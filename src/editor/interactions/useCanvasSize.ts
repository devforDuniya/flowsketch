import { useEffect, type RefObject } from 'react';
import { viewportStore } from '../../store/viewportStore';

/** Keeps the viewport store's canvasSize in sync with the element's rendered size. */
export function useCanvasSize(ref: RefObject<Element | null>): void {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => {
      const { width, height } = element.getBoundingClientRect();
      viewportStore.getState().setCanvasSize({ width, height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [ref]);
}
