import { act, fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { resetStores } from '../test/resetStores';
import EditorPage from './EditorPage';

beforeEach(resetStores);

function setup() {
  const { addNode, connect } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 } });
  const b = addNode({ center: { x: 480, y: 32 } });
  const c = addNode({ center: { x: 880, y: 32 } });
  const edge = (id: string | null) => {
    if (id === null) throw new Error('edge not created');
    return id;
  };
  const ab = edge(connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' }));
  const bc = edge(connect({ source: b, sourcePort: 'right', target: c, targetPort: 'left' }));
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  return { a, b, c, ab, bc };
}

const press = (key: string, init: KeyboardEventInit = {}) => {
  act(() => {
    fireEvent.keyDown(window, { key, ...init });
  });
};
const doc = () => documentStore.getState().doc;
const pos = (id: string) => {
  const node = doc().nodes[id];
  if (!node) throw new Error(`missing ${id}`);
  return { x: node.x, y: node.y };
};
const selectedNodes = () => [...uiStore.getState().selectedNodeIds];

describe('Delete and Backspace', () => {
  it('remove the selected nodes and every edge connected to them', () => {
    const { a, b, c, bc } = setup();
    uiStore.getState().selectOnly([a]);
    press('Delete');
    expect(doc().nodeOrder).toEqual([b, c]);
    expect(Object.keys(doc().edges)).toEqual([bc]);
    expect(selectedNodes()).toEqual([]);
  });

  it('remove a selected edge and keep its nodes', () => {
    const { ab, bc } = setup();
    uiStore.getState().setSelection([], [ab]);
    press('Backspace');
    expect(Object.keys(doc().edges)).toEqual([bc]);
    expect(doc().nodeOrder).toHaveLength(3);
  });
});

describe('Ctrl/Cmd+A', () => {
  it('selects all nodes and edges', () => {
    const { a, b, c, ab, bc } = setup();
    press('a', { metaKey: true });
    expect(selectedNodes()).toEqual([a, b, c]);
    expect([...uiStore.getState().selectedEdgeIds]).toEqual([ab, bc]);
  });
});

describe('Ctrl/Cmd+D', () => {
  it('duplicates the selection 24px down-right, with edges between duplicated nodes, and selects the copies', () => {
    const { a, b } = setup();
    uiStore.getState().selectOnly([a, b]);
    press('d', { ctrlKey: true });
    const copies = selectedNodes();
    expect(copies).toHaveLength(2);
    expect(copies).not.toContain(a);
    const [copyA, copyB] = copies;
    expect(pos(copyA ?? '')).toEqual({ x: pos(a).x + 24, y: pos(a).y + 24 });
    const edges = Object.values(doc().edges);
    expect(edges).toHaveLength(3);
    expect(edges).toContainEqual(expect.objectContaining({ source: copyA, target: copyB }));
  });
});

describe('arrow keys', () => {
  it('nudge the selection by 1px, or 10px with Shift', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    press('ArrowRight');
    press('ArrowDown');
    expect(pos(a)).toEqual({ x: 1, y: 1 });
    press('ArrowLeft', { shiftKey: true });
    press('ArrowUp', { shiftKey: true });
    expect(pos(a)).toEqual({ x: -9, y: -9 });
  });

  it('do nothing without a selection', () => {
    const { a } = setup();
    press('ArrowRight');
    expect(pos(a)).toEqual({ x: 0, y: 0 });
  });
});

describe('undo and redo', () => {
  it('Ctrl/Cmd+Z undoes and Ctrl/Cmd+Shift+Z redoes', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    press('ArrowRight', { shiftKey: true });
    press('z', { metaKey: true });
    expect(pos(a)).toEqual({ x: 0, y: 0 });
    press('Z', { metaKey: true, shiftKey: true });
    expect(pos(a)).toEqual({ x: 10, y: 0 });
  });

  it('Ctrl+Y also redoes', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    press('ArrowRight');
    press('z', { ctrlKey: true });
    press('y', { ctrlKey: true });
    expect(pos(a)).toEqual({ x: 1, y: 0 });
  });

  it('undoing a node creation also drops it from the selection', () => {
    setup();
    const id = documentStore.getState().addNode({ center: { x: 0, y: 300 } });
    uiStore.getState().selectOnly([id]);
    press('z', { ctrlKey: true });
    expect(selectedNodes()).toEqual([]);
  });
});

describe('Escape', () => {
  it('clears the selection', () => {
    const { a, ab } = setup();
    uiStore.getState().setSelection([a], [ab]);
    press('Escape');
    expect(selectedNodes()).toEqual([]);
    expect(uiStore.getState().selectedEdgeIds.size).toBe(0);
  });
});

describe('shortcuts are suppressed', () => {
  it('while typing in a text field', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    const input = document.createElement('input');
    document.body.append(input);
    fireEvent.keyDown(input, { key: 'Delete' });
    fireEvent.keyDown(input, { key: 'a', ctrlKey: true });
    fireEvent.keyDown(input, { key: 'g' });
    expect(doc().nodeOrder).toContain(a);
    expect(uiStore.getState().snapToGrid).toBe(false);
    input.remove();
  });

  it('while a label is being edited', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    uiStore.getState().startEditing(a);
    press('Delete');
    expect(doc().nodeOrder).toContain(a);
  });

  it('while the shortcuts dialog is open', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    uiStore.getState().setShortcutsOpen(true);
    press('Delete');
    expect(doc().nodeOrder).toContain(a);
  });

  it('with Alt held, so OS and browser Alt shortcuts are left alone', () => {
    const { a } = setup();
    uiStore.getState().selectOnly([a]);
    press('ArrowRight', { altKey: true });
    expect(pos(a)).toEqual({ x: 0, y: 0 });
  });
});

describe('? key', () => {
  it('opens the keyboard shortcuts dialog', () => {
    setup();
    press('?', { shiftKey: true });
    expect(uiStore.getState().shortcutsOpen).toBe(true);
  });
});
