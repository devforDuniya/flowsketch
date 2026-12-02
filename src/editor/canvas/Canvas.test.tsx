import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStores } from '../../test/resetStores';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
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

function wheel(target: Element, init: WheelEventInit) {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe('canvas pan and zoom', () => {
  it('pans when scrolling without modifiers and stops the page from scrolling', () => {
    render(<EditorPage />);
    const event = wheel(screen.getByTestId('canvas'), { deltaX: 10, deltaY: 40 });
    expect(event.defaultPrevented).toBe(true);
    expect(viewportStore.getState().viewport).toEqual({ x: -10, y: -40, zoom: 1 });
  });

  it('zooms in with Ctrl + wheel up', () => {
    render(<EditorPage />);
    wheel(screen.getByTestId('canvas'), {
      deltaY: -100,
      ctrlKey: true,
      clientX: 100,
      clientY: 100,
    });
    expect(viewportStore.getState().viewport.zoom).toBeGreaterThan(1);
  });

  it('zooms with Cmd + wheel as well', () => {
    render(<EditorPage />);
    wheel(screen.getByTestId('canvas'), { deltaY: 100, metaKey: true });
    expect(viewportStore.getState().viewport.zoom).toBeLessThan(1);
  });

  it('scales line-based wheel deltas to pixels', () => {
    render(<EditorPage />);
    wheel(screen.getByTestId('canvas'), { deltaY: 3, deltaMode: WheelEvent.DOM_DELTA_LINE });
    expect(viewportStore.getState().viewport.y).toBe(-48);
  });

  it('pans while dragging with the middle mouse button', () => {
    render(<EditorPage />);
    const canvas = screen.getByTestId('canvas');
    fireEvent.pointerDown(canvas, { button: 1, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 130, clientY: 90 });
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 130, clientY: 90 });
    expect(viewportStore.getState().viewport).toMatchObject({ x: 30, y: -10 });
  });

  it('pans with a left drag only while Space is held', () => {
    render(<EditorPage />);
    const canvas = screen.getByTestId('canvas');

    fireEvent.pointerDown(canvas, { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 50, clientY: 50 });
    fireEvent.pointerUp(canvas, { pointerId: 1 });
    expect(viewportStore.getState().viewport).toMatchObject({ x: 0, y: 0 });

    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    expect(uiStore.getState().spaceHeld).toBe(true);
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 2, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(canvas, { pointerId: 2, clientX: 50, clientY: 20 });
    fireEvent.pointerUp(canvas, { pointerId: 2 });
    fireEvent.keyUp(window, { code: 'Space', key: ' ' });
    expect(viewportStore.getState().viewport).toMatchObject({ x: 50, y: 20 });
    expect(uiStore.getState().spaceHeld).toBe(false);
  });

  it('ignores Space while typing in a text field', () => {
    render(
      <>
        <input aria-label="Label" />
        <EditorPage />
      </>,
    );
    fireEvent.keyDown(screen.getByLabelText('Label'), { code: 'Space', key: ' ' });
    expect(uiStore.getState().spaceHeld).toBe(false);
  });
});
