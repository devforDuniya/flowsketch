import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { resetStores } from '../../test/resetStores';
import { MemoryRouter } from 'react-router-dom';
import EditorPageComponent from '../EditorPage';

function EditorPage() {
  return (
    <MemoryRouter>
      <EditorPageComponent />
    </MemoryRouter>
  );
}

beforeEach(resetStores);

function nodeElement(id: string): Element {
  const element = document.querySelector(`[data-node-id="${id}"]`);
  if (!element) throw new Error(`node ${id} not rendered`);
  return element;
}

function position(id: string) {
  const node = documentStore.getState().doc.nodes[id];
  if (!node) throw new Error(`node ${id} missing`);
  return { x: node.x, y: node.y };
}

function setup() {
  const { addNode } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 } }); // top-left (0, 0)
  const b = addNode({ center: { x: 480, y: 32 } }); // top-left (400, 0)
  render(<EditorPage />);
  return { a, b, historyBefore: documentStore.getState().past.length };
}

function drag(element: Element, from: [number, number], to: [number, number], steps = 5) {
  fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientX: from[0], clientY: from[1] });
  for (let i = 1; i <= steps; i++) {
    fireEvent.pointerMove(element, {
      pointerId: 1,
      clientX: from[0] + ((to[0] - from[0]) * i) / steps,
      clientY: from[1] + ((to[1] - from[1]) * i) / steps,
    });
  }
}

describe('dragging nodes', () => {
  it('moves a node by the pointer distance and selects it', () => {
    const { a } = setup();
    drag(nodeElement(a), [10, 10], [60, 40]);
    fireEvent.pointerUp(nodeElement(a), { pointerId: 1 });
    expect(position(a)).toEqual({ x: 50, y: 30 });
    expect(uiStore.getState().selectedNodeIds).toEqual(new Set([a]));
  });

  it('records the whole drag as a single undo step', () => {
    const { a, historyBefore } = setup();
    drag(nodeElement(a), [10, 10], [110, 10], 20);
    fireEvent.pointerUp(nodeElement(a), { pointerId: 1 });
    expect(documentStore.getState().past).toHaveLength(historyBefore + 1);
    documentStore.getState().undo();
    expect(position(a)).toEqual({ x: 0, y: 0 });
  });

  it('converts screen distance to world distance at the current zoom', () => {
    const { a } = setup();
    viewportStore.setState({ viewport: { x: 0, y: 0, zoom: 2 } });
    drag(nodeElement(a), [10, 10], [110, 50]);
    fireEvent.pointerUp(nodeElement(a), { pointerId: 1 });
    expect(position(a)).toEqual({ x: 50, y: 20 });
  });

  it('moves all selected nodes together', () => {
    const { a, b } = setup();
    uiStore.getState().selectOnly([a, b]);
    drag(nodeElement(b), [410, 10], [430, 25]);
    fireEvent.pointerUp(nodeElement(b), { pointerId: 1 });
    expect(position(a)).toEqual({ x: 20, y: 15 });
    expect(position(b)).toEqual({ x: 420, y: 15 });
  });

  it('dragging an unselected node selects only that node and moves only it', () => {
    const { a, b } = setup();
    uiStore.getState().selectOnly([a]);
    drag(nodeElement(b), [410, 10], [420, 10]);
    fireEvent.pointerUp(nodeElement(b), { pointerId: 1 });
    expect(position(a)).toEqual({ x: 0, y: 0 });
    expect(uiStore.getState().selectedNodeIds).toEqual(new Set([b]));
  });

  it('snaps to the 16px grid while snapping is on', () => {
    const { a } = setup();
    uiStore.setState({ snapToGrid: true });
    drag(nodeElement(a), [0, 0], [21, 9]);
    fireEvent.pointerUp(nodeElement(a), { pointerId: 1 });
    expect(position(a)).toEqual({ x: 16, y: 16 });
  });

  it('Escape during a drag puts the node back and records nothing', () => {
    const { a, historyBefore } = setup();
    drag(nodeElement(a), [10, 10], [200, 200]);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(position(a)).toEqual({ x: 0, y: 0 });
    fireEvent.pointerUp(nodeElement(a), { pointerId: 1 });
    expect(documentStore.getState().past).toHaveLength(historyBefore);
  });

  it('a cancelled pointer (e.g. the OS took over) restores the start position', () => {
    const { a } = setup();
    drag(nodeElement(a), [10, 10], [200, 200]);
    fireEvent.pointerCancel(nodeElement(a), { pointerId: 1 });
    expect(position(a)).toEqual({ x: 0, y: 0 });
  });

  it('a click without movement selects the node but records no undo step', () => {
    const { a, historyBefore } = setup();
    fireEvent.pointerDown(nodeElement(a), { button: 0, pointerId: 1, clientX: 5, clientY: 5 });
    fireEvent.pointerUp(nodeElement(a), { pointerId: 1 });
    expect(uiStore.getState().selectedNodeIds.has(a)).toBe(true);
    expect(documentStore.getState().past).toHaveLength(historyBefore);
  });

  it('with Space held, dragging over a node pans instead of moving it', () => {
    const { a } = setup();
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    fireEvent.pointerDown(nodeElement(a), { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(screen.getByTestId('canvas'), { pointerId: 1, clientX: 40, clientY: 10 });
    fireEvent.pointerUp(screen.getByTestId('canvas'), { pointerId: 1 });
    expect(position(a)).toEqual({ x: 0, y: 0 });
    expect(viewportStore.getState().viewport.x).toBe(30);
  });
});
