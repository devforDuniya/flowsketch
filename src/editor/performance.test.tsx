import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as NodeShapeModule from './canvas/NodeShape';
import type { DiagramDoc } from '../model/types';
import { documentStore } from '../store/documentStore';
import { resetStores } from '../test/resetStores';
import EditorPage from './EditorPage';

// Count every render of a node's shape, the expensive part of a node.
const renders = vi.hoisted(() => ({ count: 0 }));
vi.mock('./canvas/NodeShape', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeShapeModule>();
  return {
    NodeShape: (props: Parameters<typeof actual.NodeShape>[0]) => {
      renders.count++;
      return actual.NodeShape(props);
    },
  };
});

const COLUMNS = 20;
const ROWS = 15;

/** 300 nodes in a grid, each connected to its right-hand neighbour (285 edges). */
function bigDiagram(): DiagramDoc {
  const doc: DiagramDoc = { version: 2, nodes: {}, nodeOrder: [], edges: {} };
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLUMNS; col++) {
      const id = `n${row}-${col}`;
      doc.nodes[id] = {
        id,
        x: col * 200,
        y: row * 120,
        width: 160,
        height: 64,
        label: id,
        shape: 'rounded',
        fill: 'white',
      };
      doc.nodeOrder.push(id);
      if (col > 0) {
        const edgeId = `e${row}-${col}`;
        doc.edges[edgeId] = {
          id: edgeId,
          source: `n${row}-${col - 1}`,
          sourcePort: 'right',
          target: id,
          targetPort: 'left',
        };
      }
    }
  }
  return doc;
}

beforeEach(() => {
  resetStores();
  documentStore.getState().loadDocument(bigDiagram());
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  renders.count = 0;
});

describe('rendering performance with 300 nodes', () => {
  it('renders all 300 nodes', () => {
    expect(document.querySelectorAll('[data-node-id]')).toHaveLength(300);
  });

  it('dragging one node re-renders only that node, once per pointer move', () => {
    const node = document.querySelector('[data-node-id="n7-10"]');
    if (!node) throw new Error('node missing');
    const moves = 20;
    fireEvent.pointerDown(node, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    for (let i = 1; i <= moves; i++) {
      fireEvent.pointerMove(node, { pointerId: 1, clientX: i * 3, clientY: i * 2 });
    }
    fireEvent.pointerUp(node, { pointerId: 1 });
    // +1 for the selection highlight when the drag starts; the other 299 nodes never re-render.
    expect(renders.count).toBeLessThanOrEqual(moves + 1);
  });

  it('panning and zooming re-render no nodes at all', () => {
    const canvas = screen.getByTestId('canvas');
    act(() => {
      for (let i = 0; i < 20; i++) {
        canvas.dispatchEvent(
          new WheelEvent('wheel', { deltaX: 5, deltaY: 7, bubbles: true, cancelable: true }),
        );
        canvas.dispatchEvent(
          new WheelEvent('wheel', { deltaY: -10, ctrlKey: true, bubbles: true, cancelable: true }),
        );
      }
    });
    expect(renders.count).toBe(0);
  });

  it('selecting all re-renders each node once, then deselecting once more', () => {
    act(() => {
      fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    });
    expect(renders.count).toBe(300);
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(renders.count).toBe(600);
  });
});
