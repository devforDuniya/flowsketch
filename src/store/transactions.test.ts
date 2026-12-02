import { describe, expect, it } from 'vitest';
import { createEmptyDoc } from '../model/doc';
import type { DiagramDoc } from '../model/types';
import { selectCanUndo } from './documentStore';
import { diffDocuments } from './history';
import { createTestStore, getNode } from './testUtils';

function storeWithNode() {
  const store = createTestStore();
  const id = store.getState().addNode({ center: { x: 80, y: 32 } });
  return { store, id, historyBefore: store.getState().past.length };
}

/** Simulates a drag: many pointermove updates between begin and commit. */
function drag(store: ReturnType<typeof createTestStore>, id: string, steps: number) {
  store.getState().beginTransaction();
  for (let i = 1; i <= steps; i++) {
    store.getState().setNodePositions(new Map([[id, { x: i * 2, y: i }]]));
  }
}

describe('transactions (one undo step per gesture)', () => {
  it('records a whole drag as one undo step, not one per pointermove', () => {
    const { store, id, historyBefore } = storeWithNode();
    drag(store, id, 100);
    store.getState().commitTransaction();
    expect(store.getState().past).toHaveLength(historyBefore + 1);
    expect(getNode(store, id)).toMatchObject({ x: 200, y: 100 });
  });

  it('undo after a drag returns the node to where the drag started', () => {
    const { store, id } = storeWithNode();
    drag(store, id, 50);
    store.getState().commitTransaction();
    store.getState().undo();
    expect(getNode(store, id)).toMatchObject({ x: 0, y: 0 });
    store.getState().redo();
    expect(getNode(store, id)).toMatchObject({ x: 100, y: 50 });
  });

  it('stores only the net change, so entry size does not grow with the number of moves', () => {
    const { store, id } = storeWithNode();
    drag(store, id, 500);
    store.getState().commitTransaction();
    expect(store.getState().past.at(-1)?.patches).toHaveLength(1);
  });

  it('records nothing for a click with no movement', () => {
    const { store, historyBefore } = storeWithNode();
    store.getState().beginTransaction();
    store.getState().commitTransaction();
    expect(store.getState().past).toHaveLength(historyBefore);
  });

  it('records nothing when a node is dragged away and back to its start', () => {
    const { store, id, historyBefore } = storeWithNode();
    store.getState().beginTransaction();
    store.getState().setNodePositions(new Map([[id, { x: 300, y: 300 }]]));
    store.getState().setNodePositions(new Map([[id, { x: 0, y: 0 }]]));
    store.getState().commitTransaction();
    expect(store.getState().past).toHaveLength(historyBefore);
  });

  it('cancel restores the document from before the gesture', () => {
    const { store, id, historyBefore } = storeWithNode();
    const before = store.getState().doc;
    drag(store, id, 10);
    store.getState().cancelTransaction();
    expect(store.getState().doc).toBe(before);
    expect(store.getState().past).toHaveLength(historyBefore);
  });

  it('ignores undo and redo while a gesture is in progress', () => {
    const { store, id } = storeWithNode();
    drag(store, id, 3);
    expect(selectCanUndo(store.getState())).toBe(false);
    store.getState().undo();
    expect(getNode(store, id)).toMatchObject({ x: 6, y: 3 });
  });

  it('ignores a nested beginTransaction so the original start point is kept', () => {
    const { store, id } = storeWithNode();
    drag(store, id, 5);
    store.getState().beginTransaction();
    store.getState().commitTransaction();
    store.getState().undo();
    expect(getNode(store, id)).toMatchObject({ x: 0, y: 0 });
  });

  it('clears the redo stack when a gesture commits a change', () => {
    const { store, id } = storeWithNode();
    store.getState().undo();
    store.getState().redo();
    store.getState().undo();
    expect(store.getState().future).toHaveLength(1);
    store.getState().redo();
    drag(store, id, 2);
    store.getState().commitTransaction();
    expect(store.getState().future).toHaveLength(0);
  });
});

describe('replaceDocument', () => {
  it('swaps in a new document as a single undoable step', () => {
    const { store } = storeWithNode();
    const before = store.getState().doc;
    const imported: DiagramDoc = {
      version: 1,
      nodes: {
        x: {
          id: 'x',
          x: 0,
          y: 0,
          width: 100,
          height: 40,
          label: 'X',
          shape: 'ellipse',
          fill: 'red',
        },
      },
      nodeOrder: ['x'],
      edges: {},
    };
    store.getState().replaceDocument(imported);
    expect(store.getState().doc).toEqual(imported);
    store.getState().undo();
    expect(store.getState().doc).toEqual(before);
  });
});

describe('diffDocuments', () => {
  it('returns null for the same document', () => {
    const doc = createEmptyDoc();
    expect(diffDocuments(doc, doc)).toBeNull();
  });

  it('produces inverse patches that restore the base', () => {
    const { store } = storeWithNode();
    const base = store.getState().doc;
    store.getState().addNode({ center: { x: 500, y: 500 } });
    const next = store.getState().doc;
    const entry = diffDocuments(base, next);
    expect(entry).not.toBeNull();
    // Patches add one node (and replace nodeOrder); inverse removes it again.
    expect(entry?.patches.map((p) => p.op).sort()).toEqual(['add', 'replace']);
    expect(entry?.inversePatches.map((p) => p.op).sort()).toEqual(['remove', 'replace']);
  });
});
