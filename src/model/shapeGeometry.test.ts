import { describe, expect, it } from 'vitest';
import { shapeGeometry } from './shapeGeometry';

describe('shapeGeometry', () => {
  it('describes a rectangle with square corners', () => {
    expect(shapeGeometry('rect', 160, 64)).toEqual({ kind: 'rect', width: 160, height: 64, rx: 0 });
  });

  it('describes a rounded rectangle with a 12px corner radius', () => {
    expect(shapeGeometry('rounded', 160, 64)).toMatchObject({ kind: 'rect', rx: 12 });
  });

  it('describes an ellipse inscribed in the bounding box', () => {
    expect(shapeGeometry('ellipse', 160, 64)).toEqual({
      kind: 'ellipse',
      cx: 80,
      cy: 32,
      rx: 80,
      ry: 32,
    });
  });

  it('describes a diamond touching the midpoint of each side, where the ports are', () => {
    expect(shapeGeometry('diamond', 160, 64)).toEqual({
      kind: 'polygon',
      points: '80,0 160,32 80,64 0,32',
    });
  });
});
