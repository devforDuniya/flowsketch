import { describe, expect, it } from 'vitest';
import { createEmptyDoc } from '../model/doc';
import type { DiagramDoc } from '../model/types';
import { createUiStore } from './uiStore';

describe('UI store selection', () => {
  it('replaces the selection with nodes and edges', () => {
    const store = createUiStore();
    store.getState().setSelection(['a', 'b'], ['e1']);
    expect([...store.getState().selectedNodeIds]).toEqual(['a', 'b']);
    expect([...store.getState().selectedEdgeIds]).toEqual(['e1']);
  });

  it('selectOnly selects nodes and deselects any edges', () => {
    const store = createUiStore();
    store.getState().setSelection([], ['e1']);
    store.getState().selectOnly(['a']);
    expect(store.getState().selectedEdgeIds.size).toBe(0);
    expect([...store.getState().selectedNodeIds]).toEqual(['a']);
  });

  it('toggles nodes and edges in and out of the selection', () => {
    const store = createUiStore();
    store.getState().toggleNode('a');
    store.getState().toggleNode('b');
    store.getState().toggleNode('a');
    store.getState().toggleEdge('e1');
    expect([...store.getState().selectedNodeIds]).toEqual(['b']);
    expect([...store.getState().selectedEdgeIds]).toEqual(['e1']);
  });

  it('clears both nodes and edges', () => {
    const store = createUiStore();
    store.getState().setSelection(['a'], ['e1']);
    store.getState().clearSelection();
    expect(store.getState().selectedNodeIds.size).toBe(0);
    expect(store.getState().selectedEdgeIds.size).toBe(0);
  });

  it('prunes selected and edited ids that no longer exist in the document', () => {
    const store = createUiStore();
    const doc: DiagramDoc = {
      ...createEmptyDoc(),
      nodes: {
        a: { id: 'a', x: 0, y: 0, width: 10, height: 10, label: '', shape: 'rect', fill: 'white' },
      },
      nodeOrder: ['a'],
    };
    store.getState().setSelection(['a', 'gone'], ['gone-edge']);
    store.getState().startEditing('gone');
    store.getState().pruneSelection(doc);
    expect([...store.getState().selectedNodeIds]).toEqual(['a']);
    expect(store.getState().selectedEdgeIds.size).toBe(0);
    expect(store.getState().editingNodeId).toBeNull();
  });

  it('does not notify subscribers when nothing changes', () => {
    const store = createUiStore();
    let calls = 0;
    store.subscribe(() => calls++);
    store.getState().clearSelection();
    store.getState().setSpaceHeld(false);
    store.getState().stopEditing();
    store.getState().pruneSelection(createEmptyDoc());
    expect(calls).toBe(0);
  });
});

describe('UI store settings', () => {
  it('starts with snapping off and toggles it', () => {
    const store = createUiStore();
    expect(store.getState().snapToGrid).toBe(false);
    store.getState().toggleSnap();
    expect(store.getState().snapToGrid).toBe(true);
  });
});
