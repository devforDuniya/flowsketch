import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';

beforeEach(resetStores);

// Node A: (0,0)–(160,64), right port at (160, 32).
// Node B: (400,0)–(560,64), left port at (400, 32), top port at (480, 0).
function setup() {
  const { addNode } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 }, label: 'A' });
  const b = addNode({ center: { x: 480, y: 32 }, label: 'B' });
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  return { a, b };
}

function port(nodeId: string, side: string): Element {
  const element = document.querySelector(`[data-node-id="${nodeId}"] [data-port="${side}"] circle`);
  if (!element) throw new Error(`port ${side} of ${nodeId} not rendered`);
  return element;
}

const edges = () => Object.values(documentStore.getState().doc.edges);

function dragFromPort(from: Element, to: { x: number; y: number }, start = { x: 160, y: 32 }) {
  fireEvent.pointerDown(from, { button: 0, pointerId: 7, clientX: start.x, clientY: start.y });
  const canvas = screen.getByTestId('canvas');
  fireEvent.pointerMove(canvas, { pointerId: 7, clientX: to.x, clientY: to.y });
  return canvas;
}

describe('connecting nodes', () => {
  it('renders four ports per node', () => {
    const { a } = setup();
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(port(a, side)).toBeInTheDocument();
    }
  });

  it('dragging from a port to a port on another node creates exactly one edge', () => {
    const { a, b } = setup();
    const canvas = dragFromPort(port(a, 'right'), { x: 402, y: 30 });
    fireEvent.pointerUp(canvas, { pointerId: 7, clientX: 402, clientY: 30 });
    expect(edges()).toEqual([
      expect.objectContaining({ source: a, sourcePort: 'right', target: b, targetPort: 'left' }),
    ]);
  });

  it('shows a live preview that snaps to the nearby target port', () => {
    const { a } = setup();
    dragFromPort(port(a, 'right'), { x: 300, y: 200 });
    expect(screen.getByTestId('connection-preview')).toBeInTheDocument();
    expect(screen.queryByTestId('connection-target')).not.toBeInTheDocument();
    expect(screen.getByTestId('canvas')).toHaveAttribute('data-connecting');

    fireEvent.pointerMove(screen.getByTestId('canvas'), { pointerId: 7, clientX: 476, clientY: 4 });
    const target = screen.getByTestId('connection-target');
    expect(target).toHaveAttribute('cx', '480');
    expect(target).toHaveAttribute('cy', '0');
  });

  it('cancels when released away from any port', () => {
    const { a } = setup();
    const canvas = dragFromPort(port(a, 'right'), { x: 300, y: 300 });
    fireEvent.pointerUp(canvas, { pointerId: 7, clientX: 300, clientY: 300 });
    expect(edges()).toEqual([]);
    expect(screen.queryByTestId('connection-preview')).not.toBeInTheDocument();
  });

  it('cancels when released on a port of the same node (no self-loops)', () => {
    const { a } = setup();
    const canvas = dragFromPort(port(a, 'right'), { x: 80, y: 64 });
    fireEvent.pointerUp(canvas, { pointerId: 7, clientX: 80, clientY: 64 });
    expect(edges()).toEqual([]);
  });

  it('Escape cancels the connection and keeps the selection', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    const canvas = dragFromPort(port(a, 'right'), { x: 402, y: 32 });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.pointerUp(canvas, { pointerId: 7, clientX: 402, clientY: 32 });
    expect(edges()).toEqual([]);
    expect(uiStore.getState().connection).toBeNull();
    expect(uiStore.getState().selectedNodeIds.has(a)).toBe(true);
  });

  it('does not create a duplicate when the same two nodes are connected again', () => {
    const { a } = setup();
    for (let i = 0; i < 2; i++) {
      const canvas = dragFromPort(port(a, 'right'), { x: 480, y: 64 });
      fireEvent.pointerUp(canvas, { pointerId: 7, clientX: 480, clientY: 64 });
    }
    expect(edges()).toHaveLength(1);
  });

  it('starting from a port does not drag the node', () => {
    const { a } = setup();
    const canvas = dragFromPort(port(a, 'right'), { x: 300, y: 300 });
    fireEvent.pointerUp(canvas, { pointerId: 7 });
    expect(documentStore.getState().doc.nodes[a]).toMatchObject({ x: 0, y: 0 });
  });
});
