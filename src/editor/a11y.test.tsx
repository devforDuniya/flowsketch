import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { viewportStore } from '../store/viewportStore';
import { resetStores } from '../test/resetStores';
import EditorPage from './EditorPage';

beforeEach(resetStores);

function setup() {
  const { addNode } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 }, label: 'First' });
  const b = addNode({ center: { x: 480, y: 32 }, label: 'Second' });
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  return { a, b };
}

describe('keyboard access to nodes', () => {
  it('nodes are Tab stops with button semantics, in paint order', () => {
    setup();
    const nodes = screen.getAllByRole('button', { name: /^Node: / });
    expect(nodes.map((n) => n.getAttribute('aria-label'))).toEqual(['Node: First', 'Node: Second']);
    for (const node of nodes) expect(node).toHaveAttribute('tabindex', '0');
  });

  it('focusing a node from the keyboard selects it, and arrow keys then move it', () => {
    const { b } = setup();
    act(() => {
      screen.getByRole('button', { name: 'Node: Second' }).focus();
    });
    expect([...uiStore.getState().selectedNodeIds]).toEqual([b]);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Node: Second' }), { key: 'ArrowDown' });
    expect(documentStore.getState().doc.nodes[b]?.y).toBe(1);
  });

  it('Enter or F2 on a selected node opens the label editor', () => {
    const { a } = setup();
    act(() => {
      uiStore.getState().selectOnly([a]);
    });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByRole('textbox', { name: 'Node label' })).toHaveValue('First');
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Node label' }), { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'F2' });
    expect(screen.getByRole('textbox', { name: 'Node label' })).toBeInTheDocument();
  });

  it('Enter does nothing with several nodes selected', () => {
    const { a, b } = setup();
    act(() => {
      uiStore.getState().selectOnly([a, b]);
    });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.queryByRole('textbox', { name: 'Node label' })).not.toBeInTheDocument();
  });
});

describe('buttons keep their keyboard activation', () => {
  it('Space on a focused toolbar button is not swallowed by Space-to-pan', () => {
    setup();
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' });
    const event = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    zoomIn.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(uiStore.getState().spaceHeld).toBe(false);
  });

  it('Enter on a focused toolbar button does not open the label editor', async () => {
    const user = userEvent.setup();
    const { a } = setup();
    act(() => {
      uiStore.getState().selectOnly([a]);
    });
    screen.getByRole('button', { name: 'Zoom in' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('textbox', { name: 'Node label' })).not.toBeInTheDocument();
    expect(viewportStore.getState().viewport.zoom).toBeCloseTo(1.2);
  });
});

describe('screen reader support', () => {
  it('announces selection changes in a polite live region', () => {
    const { a, b } = setup();
    const announcer = screen.getByTestId('selection-announcer');
    expect(announcer).toHaveAttribute('aria-live', 'polite');
    act(() => {
      uiStore.getState().setSelection([a, b], []);
    });
    expect(announcer).toHaveTextContent('2 nodes selected');
    act(() => {
      uiStore.getState().clearSelection();
    });
    expect(announcer).toHaveTextContent('Nothing selected');
  });

  it('exposes the canvas as a group so its nodes stay in the accessibility tree', () => {
    setup();
    const canvas = screen.getByRole('group', { name: 'Diagram canvas' });
    expect(canvas).toContainElement(screen.getByRole('button', { name: 'Node: First' }));
  });

  it('describes how to use the canvas', () => {
    setup();
    expect(screen.getByTestId('canvas')).toHaveAccessibleDescription(/Tab moves between nodes/);
  });
});

describe('Safari trackpad pinch', () => {
  function gesture(type: string, init: { scale: number; clientX: number; clientY: number }) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, init);
    screen.getByTestId('canvas').dispatchEvent(event);
    return event;
  }

  it('zooms with gesture events, anchored at the pointer, and stops page zoom', () => {
    setup();
    gesture('gesturestart', { scale: 1, clientX: 100, clientY: 100 });
    const change = gesture('gesturechange', { scale: 2, clientX: 100, clientY: 100 });
    gesture('gestureend', { scale: 2, clientX: 100, clientY: 100 });
    expect(change.defaultPrevented).toBe(true);
    // World point (100, 100) stays under the pointer at 2×: offset = 100 - 100 × 2
    expect(viewportStore.getState().viewport).toEqual({ x: -100, y: -100, zoom: 2 });
  });
});
