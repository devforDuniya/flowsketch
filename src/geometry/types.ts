export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Rect extends Point, Size {}

/**
 * Maps world coordinates (where nodes live) to screen coordinates (pixels
 * relative to the canvas element's top-left corner):
 *
 *   screen = world * zoom + (x, y)
 *
 * So (x, y) is where the world origin appears on screen.
 */
export interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}
