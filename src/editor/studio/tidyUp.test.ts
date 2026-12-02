import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { viewportStore } from '../../store/viewportStore';
import { resetStores } from '../../test/resetStores';
import { finishTidyUp, TIDY_DURATION_MS, tidyUp } from './tidyUp';

beforeEach(() => {
  resetStores();
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
});

afterEach(() => {
  finishTidyUp();
  vi.useRealTimers();
});

function scrambled() {
  const { addNode, connect } = documentStore.getState();
  const a = addNode({ center: { x: 900, y: 50 } });
  const b = addNode({ center: { x: 100, y: 600 } });
  const c = addNode({ center: { x: 500, y: 300 } });
  connect({ source: a, sourcePort: 'top', target: b, targetPort: 'top' });
  connect({ source: b, sourcePort: 'top', target: c, targetPort: 'top' });
  return { a, b, c, historyBefore: documentStore.getState().past.length };
}

const x = (id: string) => documentStore.getState().doc.nodes[id]?.x ?? NaN;

describe('tidy up', () => {
  it('animates nodes into layered order and records one undo step', () => {
    const { a, b, c, historyBefore } = scrambled();
    expect(tidyUp('LR')).toBe(true);
    vi.advanceTimersByTime(TIDY_DURATION_MS / 2);
    expect(documentStore.getState().transactionBase).not.toBeNull();
    vi.advanceTimersByTime(TIDY_DURATION_MS);
    expect(documentStore.getState().transactionBase).toBeNull();
    expect(x(a)).toBeLessThan(x(b));
    expect(x(b)).toBeLessThan(x(c));
    expect(documentStore.getState().past).toHaveLength(historyBefore + 1);
    expect(
      Object.values(documentStore.getState().doc.edges).every((e) => e.sourcePort === 'right'),
    ).toBe(true);
  });

  it('a single undo restores the original positions and ports', () => {
    const { a } = scrambled();
    const original = documentStore.getState().doc;
    tidyUp();
    vi.advanceTimersByTime(TIDY_DURATION_MS * 2);
    documentStore.getState().undo();
    expect(documentStore.getState().doc).toEqual(original);
    expect(x(a)).toBe(820);
  });

  it('finishTidyUp jumps to the final layout and commits immediately', () => {
    const { a, b, historyBefore } = scrambled();
    tidyUp();
    finishTidyUp();
    expect(documentStore.getState().transactionBase).toBeNull();
    expect(x(a)).toBeLessThan(x(b));
    expect(documentStore.getState().past).toHaveLength(historyBefore + 1);
  });

  it('frames the laid-out diagram in the view', () => {
    scrambled();
    tidyUp();
    finishTidyUp();
    expect(viewportStore.getState().viewport.zoom).toBeLessThanOrEqual(1);
  });

  it('does nothing on an empty diagram', () => {
    expect(tidyUp()).toBe(false);
  });
});
