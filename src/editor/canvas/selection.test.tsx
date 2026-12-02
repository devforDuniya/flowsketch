import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';

beforeEach(resetStores);

// Three nodes in a row: a at x 0–160, b at 300–460, c at 600–760; all y 0–64.
function setup() {
  const { addNode } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 } });
  const b = addNode({ center: { x: 380, y: 32 } });
  const c = addNode({ center: { x: 680, y: 32 } });
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  return { a, b, c };
}

const selected = () => [...uiStore.getState().selectedNodeIds].sort();

function nodeElement(id: string): Element {
  const element = document.querySelector(`[data-node-id="${id}"] > :first-child`);
  if (!element) throw new Error(`node ${id} not rendered`);
  return element;
}

function click(element: Element, init: { shiftKey?: boolean } = {}) {
  fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientX: 10, clientY: 10, ...init });
  fireEvent.pointerUp(element, { pointerId: 1, clientX: 10, clientY: 10 });
}

function marquee(from: [number, number], to: [number, number], init: { shiftKey?: boolean } = {}) {
  const canvas = screen.getByTestId('canvas');
  fireEvent.pointerDown(canvas, {
    button: 0,
    pointerId: 2,
    clientX: from[0],
    clientY: from[1],
    ...init,
  });
  fireEvent.pointerMove(canvas, { pointerId: 2, clientX: to[0], clientY: to[1] });
  return canvas;
}

describe('click selection', () => {
  it('clicking a node selects only that node', () => {
    const { a, b } = setup();
    click(nodeElement(a));
    click(nodeElement(b));
    expect(selected()).toEqual([b]);
  });

  it('Shift+click adds a node to the selection and removes it on a second Shift+click', () => {
    const { a, b } = setup();
    click(nodeElement(a));
    click(nodeElement(b), { shiftKey: true });
    expect(selected()).toEqual([a, b].sort());
    click(nodeElement(a), { shiftKey: true });
    expect(selected()).toEqual([b]);
  });
});

describe('marquee selection', () => {
  it('selects every node the rectangle touches, even partially', () => {
    const { a, b, c } = setup();
    // From above a's right half to below the middle of b: touches a and b, not c.
    const canvas = marquee([100, -20], [320, 100]);
    expect(screen.getByTestId('marquee')).toBeInTheDocument();
    expect(selected()).toEqual([a, b].sort());
    fireEvent.pointerUp(canvas, { pointerId: 2, clientX: 320, clientY: 100 });
    expect(screen.queryByTestId('marquee')).not.toBeInTheDocument();
    expect(selected()).not.toContain(c);
  });

  it('works when dragged right-to-left', () => {
    const { b, c } = setup();
    const canvas = marquee([700, 100], [400, 10]);
    fireEvent.pointerUp(canvas, { pointerId: 2 });
    expect(selected()).toEqual([b, c].sort());
  });

  it('Shift+marquee adds to the existing selection', () => {
    const { a, c } = setup();
    uiStore.getState().selectOnly([a]);
    const canvas = marquee([620, 10], [640, 20], { shiftKey: true });
    fireEvent.pointerUp(canvas, { pointerId: 2 });
    expect(selected()).toEqual([a, c].sort());
  });

  it('a plain click on empty space clears the selection', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    const canvas = screen.getByTestId('canvas');
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 3, clientX: 200, clientY: 300 });
    fireEvent.pointerMove(canvas, { pointerId: 3, clientX: 201, clientY: 301 });
    fireEvent.pointerUp(canvas, { pointerId: 3 });
    expect(selected()).toEqual([]);
    expect(screen.queryByTestId('marquee')).not.toBeInTheDocument();
  });

  it('Escape during a marquee restores the previous selection', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    marquee([280, -20], [800, 100]);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(selected()).toEqual([a]);
    expect(screen.queryByTestId('marquee')).not.toBeInTheDocument();
  });

  it('selects in world coordinates when the view is zoomed', () => {
    const { b } = setup();
    // At 50% zoom, b (world x 300–460) appears at screen x 150–230 and a ends at screen x 80.
    act(() => {
      viewportStore.setState({ viewport: { x: 0, y: 0, zoom: 0.5 } });
    });
    const canvas = marquee([140, -10], [240, 10]);
    fireEvent.pointerUp(canvas, { pointerId: 2 });
    expect(selected()).toEqual([b]);
  });
});
