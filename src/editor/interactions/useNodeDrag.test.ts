import { describe, expect, it } from 'vitest';
import { dragPositions } from './useNodeDrag';

const starts = new Map([
  ['a', { x: 3, y: 5 }],
  ['b', { x: 103, y: 205 }],
]);

describe('dragPositions', () => {
  it('moves every dragged node by the same delta', () => {
    expect(dragPositions(starts, 'a', { x: 10, y: -4 }, false)).toEqual(
      new Map([
        ['a', { x: 13, y: 1 }],
        ['b', { x: 113, y: 201 }],
      ]),
    );
  });

  it('snaps the grabbed node to the grid and keeps the others at the same relative offset', () => {
    const positions = dragPositions(starts, 'a', { x: 10, y: 10 }, true);
    // a: 3 + 10 = 13 → 16, 5 + 10 = 15 → 16
    expect(positions.get('a')).toEqual({ x: 16, y: 16 });
    // b keeps its offset of (100, 200) from a
    expect(positions.get('b')).toEqual({ x: 116, y: 216 });
  });
});
