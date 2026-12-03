import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestStore } from '../store/testUtils';
import { startAutosave } from './autosave';
import { parseDiagramJson } from './schema';
import { STORAGE_KEY, type KeyValueStorage } from './storage';

function setup() {
  const writes: string[] = [];
  const storage: KeyValueStorage = {
    getItem: () => null,
    setItem: (key, value) => {
      if (key === STORAGE_KEY) writes.push(value);
    },
  };
  const target = new EventTarget() as EventTarget & {
    document: { visibilityState: DocumentVisibilityState };
  };
  target.document = { visibilityState: 'visible' };
  const store = createTestStore();
  const stop = startAutosave({ store, storage, delayMs: 400, target });
  return { store, writes, target, stop };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('autosave', () => {
  it('saves once, a short while after a burst of changes stops', () => {
    const { store, writes } = setup();
    store.getState().addNode({ center: { x: 0, y: 0 } });
    vi.advanceTimersByTime(200);
    store.getState().addNode({ center: { x: 200, y: 0 } });
    vi.advanceTimersByTime(399);
    expect(writes).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(writes).toHaveLength(1);
    // What autosave writes must itself be a valid diagram.
    const saved = parseDiagramJson(writes[0] ?? '');
    expect(saved.ok && saved.doc.nodeOrder).toHaveLength(2);
  });

  it('does not save in the middle of a drag, and saves after it is committed', () => {
    const { store, writes } = setup();
    const id = store.getState().addNode({ center: { x: 0, y: 0 } });
    vi.advanceTimersByTime(400);
    expect(writes).toHaveLength(1);

    store.getState().beginTransaction();
    store.getState().setNodePositions(new Map([[id, { x: 50, y: 50 }]]));
    vi.advanceTimersByTime(2000);
    expect(writes).toHaveLength(1);

    store.getState().commitTransaction();
    vi.advanceTimersByTime(400);
    expect(writes).toHaveLength(2);
  });

  it('flushes pending changes immediately when the page is hidden', () => {
    const { store, writes, target } = setup();
    store.getState().addNode({ center: { x: 0, y: 0 } });
    target.document.visibilityState = 'hidden';
    target.dispatchEvent(new Event('visibilitychange'));
    expect(writes).toHaveLength(1);
  });

  it('flushes pending changes on pagehide (reload or tab close)', () => {
    const { store, writes, target } = setup();
    store.getState().addNode({ center: { x: 0, y: 0 } });
    target.dispatchEvent(new Event('pagehide'));
    expect(writes).toHaveLength(1);
  });

  it('does not write when nothing changed', () => {
    const { writes, target } = setup();
    target.dispatchEvent(new Event('pagehide'));
    vi.advanceTimersByTime(1000);
    expect(writes).toHaveLength(0);
  });

  it('flushes on stop and then stops listening', () => {
    const { store, writes, stop } = setup();
    store.getState().addNode({ center: { x: 0, y: 0 } });
    stop();
    expect(writes).toHaveLength(1);
    store.getState().addNode({ center: { x: 0, y: 0 } });
    vi.advanceTimersByTime(1000);
    expect(writes).toHaveLength(1);
  });
});

const visiblePage: { visibilityState: DocumentVisibilityState } = { visibilityState: 'visible' };

describe('autosave with several tabs', () => {
  it('does not write content identical to what it last wrote (no ping-pong between tabs)', () => {
    vi.useFakeTimers();
    const writes: string[] = [];
    const store = createTestStore();
    const stop = startAutosave({
      store,
      storage: { getItem: () => null, setItem: (_k, v) => writes.push(v) },
      delayMs: 10,
      target: Object.assign(new EventTarget(), { document: visiblePage }),
    });
    const id = store.getState().addNode({ center: { x: 0, y: 0 } });
    vi.advanceTimersByTime(10);
    expect(writes).toHaveLength(1);
    // Same content arriving as a new object (as when another tab's save is adopted).
    const saved = parseDiagramJson(writes[0] ?? '');
    if (!saved.ok) throw new Error('autosave wrote an invalid diagram');
    store.getState().loadDocument(saved.doc);
    vi.advanceTimersByTime(10);
    expect(writes).toHaveLength(1);
    expect(store.getState().doc.nodes[id]).toBeDefined();
    stop();
    vi.useRealTimers();
  });
});
