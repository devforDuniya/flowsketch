import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagramDoc } from '../model/types';
import { createTestStore } from '../store/testUtils';
import { STORAGE_KEY } from './storage';
import { startTabSync } from './tabSync';

const other: DiagramDoc = {
  version: 2,
  nodes: {
    x: {
      id: 'x',
      x: 0,
      y: 0,
      width: 160,
      height: 64,
      label: 'From the other tab',
      shape: 'rounded',
      fill: 'blue',
    },
  },
  nodeOrder: ['x'],
  edges: {},
};

function setup(canApply = () => true) {
  const target = new EventTarget();
  const store = createTestStore();
  const onApplied = vi.fn();
  const stop = startTabSync({ store, canApply, onApplied, target });
  const receive = (value: string | null, key = STORAGE_KEY) => {
    target.dispatchEvent(new StorageEvent('storage', { key, newValue: value }));
  };
  return { store, onApplied, receive, stop };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('tab sync', () => {
  it('adopts a diagram saved by another tab and reports it', () => {
    const { store, onApplied, receive } = setup();
    store.getState().addNode({ center: { x: 0, y: 0 }, label: 'Local' });
    receive(JSON.stringify(other));
    expect(store.getState().doc).toEqual(other);
    expect(store.getState().past).toHaveLength(0);
    expect(onApplied).toHaveBeenCalledOnce();
  });

  it('ignores other keys, deletions and identical content', () => {
    const { store, onApplied, receive } = setup();
    receive(JSON.stringify(other), 'flowsketch:theme');
    receive(null);
    receive(JSON.stringify(store.getState().doc));
    expect(onApplied).not.toHaveBeenCalled();
  });

  it('ignores invalid data from another tab with a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { store, receive } = setup();
    const before = store.getState().doc;
    receive('{"version":2,"nodes":"nope"}');
    expect(store.getState().doc).toBe(before);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('waits until a drag in progress is committed, then applies', () => {
    const { store, receive } = setup();
    const id = store.getState().addNode({ center: { x: 0, y: 0 } });
    store.getState().beginTransaction();
    store.getState().setNodePositions(new Map([[id, { x: 50, y: 50 }]]));
    receive(JSON.stringify(other));
    expect(store.getState().doc.nodes[id]).toBeDefined();
    store.getState().commitTransaction();
    expect(store.getState().doc).toEqual(other);
  });

  it('waits while a label is being edited', () => {
    let editing = true;
    const { store, receive } = setup(() => !editing);
    receive(JSON.stringify(other));
    expect(store.getState().doc.nodeOrder).toEqual([]);
    editing = false;
    vi.advanceTimersByTime(500);
    expect(store.getState().doc).toEqual(other);
  });

  it('stops listening when stopped', () => {
    const { store, receive, stop } = setup();
    stop();
    receive(JSON.stringify(other));
    expect(store.getState().doc.nodeOrder).toEqual([]);
  });
});
