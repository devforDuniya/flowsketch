import type { Point } from '../../geometry/types';

/** Converts a pointer's client coordinates to coordinates relative to the canvas element. */
export function clientToCanvas(element: Element, clientX: number, clientY: number): Point {
  const rect = element.getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}
