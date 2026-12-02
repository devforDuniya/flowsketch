import { describe, expect, it } from 'vitest';
import { createUiStore } from './uiStore';

describe('UI store', () => {
  it('replaces the selection and clears it', () => {
    const store = createUiStore();
    store.getState().selectOnly(['a', 'b']);
    expect([...store.getState().selectedNodeIds]).toEqual(['a', 'b']);
    store.getState().clearSelection();
    expect(store.getState().selectedNodeIds.size).toBe(0);
  });

  it('starts with snapping off and toggles it', () => {
    const store = createUiStore();
    expect(store.getState().snapToGrid).toBe(false);
    store.getState().toggleSnap();
    expect(store.getState().snapToGrid).toBe(true);
  });

  it('does not notify subscribers when clearing an already-empty selection', () => {
    const store = createUiStore();
    let calls = 0;
    store.subscribe(() => calls++);
    store.getState().clearSelection();
    store.getState().setSpaceHeld(false);
    expect(calls).toBe(0);
  });
});
