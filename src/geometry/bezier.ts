import type { Point, Rect } from './types';

export const PORT_SIDES = ['top', 'right', 'bottom', 'left'] as const;
export type PortSide = (typeof PORT_SIDES)[number];

/** Unit vector pointing out of the node from each port. */
export const PORT_DIRECTIONS: Record<PortSide, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

/** Control handles never shrink below this, so short edges still leave their port cleanly. */
export const MIN_CONTROL_OFFSET = 40;
/** …and never grow past this, so long edges don't balloon out. */
export const MAX_CONTROL_OFFSET = 160;

export interface CubicBezier {
  readonly start: Point;
  readonly c1: Point;
  readonly c2: Point;
  readonly end: Point;
}

/**
 * Midpoint of the bounding box edge on the given side. For all four shapes
 * (rectangle, rounded rectangle, ellipse, diamond) this point lies on the
 * shape's outline, so one formula works for every shape.
 */
export function portPosition(rect: Rect, side: PortSide): Point {
  switch (side) {
    case 'top':
      return { x: rect.x + rect.width / 2, y: rect.y };
    case 'right':
      return { x: rect.x + rect.width, y: rect.y + rect.height / 2 };
    case 'bottom':
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height };
    case 'left':
      return { x: rect.x, y: rect.y + rect.height / 2 };
  }
}

export function controlOffset(start: Point, end: Point): number {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  return Math.min(MAX_CONTROL_OFFSET, Math.max(MIN_CONTROL_OFFSET, distance / 2));
}

/**
 * Builds the curve for an edge. Each control point sits `offset` away from
 * its endpoint along the port's outward direction, so the curve leaves and
 * enters each node perpendicular to the side it's attached to.
 *
 * `endSide` is null for the live preview while dragging a new connection:
 * the pointer has no direction, so the second handle collapses onto the end.
 */
export function edgeCurve(
  start: Point,
  startSide: PortSide,
  end: Point,
  endSide: PortSide | null,
): CubicBezier {
  const offset = controlOffset(start, end);
  const startDir = PORT_DIRECTIONS[startSide];
  const c1 = { x: start.x + startDir.x * offset, y: start.y + startDir.y * offset };
  if (endSide === null) return { start, c1, c2: end, end };
  const endDir = PORT_DIRECTIONS[endSide];
  const c2 = { x: end.x + endDir.x * offset, y: end.y + endDir.y * offset };
  return { start, c1, c2, end };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** SVG path data for the curve; rounded to 2 decimals to keep the DOM and exports small. */
export function curveToPath({ start, c1, c2, end }: CubicBezier): string {
  return (
    `M ${round(start.x)} ${round(start.y)} ` +
    `C ${round(c1.x)} ${round(c1.y)}, ${round(c2.x)} ${round(c2.y)}, ${round(end.x)} ${round(end.y)}`
  );
}

function cubicAt(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

export function pointOnCurve({ start, c1, c2, end }: CubicBezier, t: number): Point {
  return {
    x: cubicAt(start.x, c1.x, c2.x, end.x, t),
    y: cubicAt(start.y, c1.y, c2.y, end.y, t),
  };
}

/**
 * Parameter values in (0, 1) where one axis of the curve has a local
 * extremum: the roots of the derivative, a quadratic a·t² + b·t + c.
 */
function extremaParams(p0: number, p1: number, p2: number, p3: number): number[] {
  const a = 3 * (-p0 + 3 * p1 - 3 * p2 + p3);
  const b = 6 * (p0 - 2 * p1 + p2);
  const c = 3 * (p1 - p0);
  const EPS = 1e-12;
  const roots: number[] = [];
  if (Math.abs(a) < EPS) {
    if (Math.abs(b) > EPS) roots.push(-c / b);
  } else {
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      roots.push((-b + sq) / (2 * a), (-b - sq) / (2 * a));
    }
  }
  return roots.filter((t) => t > 0 && t < 1);
}

/**
 * Exact axis-aligned bounding box of the curve (tighter than the box around
 * the control points). Used so exports and fit-to-content include edges
 * that bulge outside the nodes.
 */
export function curveBounds(curve: CubicBezier): Rect {
  const { start, c1, c2, end } = curve;
  const ts = [
    0,
    1,
    ...extremaParams(start.x, c1.x, c2.x, end.x),
    ...extremaParams(start.y, c1.y, c2.y, end.y),
  ];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const t of ts) {
    const p = pointOnCurve(curve, t);
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
