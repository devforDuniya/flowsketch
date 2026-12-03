import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWorkerRunner, type WorkerLike } from './scriptRunner';

/** A fake Worker: `respond` decides what (if anything) the script posts back. */
function fakeWorkers(respond: (message: { code: string; input: unknown }) => unknown) {
  const created: (WorkerLike & { terminated: boolean })[] = [];
  const factory = () => {
    const worker: WorkerLike & { terminated: boolean } = {
      terminated: false,
      onmessage: null,
      onerror: null,
      postMessage(message) {
        const reply = respond(message as { code: string; input: unknown });
        if (reply !== undefined)
          queueMicrotask(() => worker.onmessage?.({ data: reply } as MessageEvent));
      },
      terminate() {
        worker.terminated = true;
      },
    };
    created.push(worker);
    return worker;
  };
  return { factory, created };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('script runner', () => {
  it('returns the script result and terminates its worker', async () => {
    const { factory, created } = fakeWorkers(({ input }) => ({
      ok: true,
      value: (input as number) * 2,
    }));
    const run = createWorkerRunner(1000, factory);
    await expect(run('return input * 2', 21, {})).resolves.toEqual({ ok: true, value: 42 });
    expect(created[0]?.terminated).toBe(true);
  });

  it('passes script errors through', async () => {
    const { factory } = fakeWorkers(() => ({
      ok: false,
      error: 'ReferenceError: x is not defined',
    }));
    await expect(createWorkerRunner(1000, factory)('return x', 1, {})).resolves.toMatchObject({
      ok: false,
      error: /ReferenceError/,
    });
  });

  it('stops a script that runs too long (an infinite loop) and terminates the worker', async () => {
    const { factory, created } = fakeWorkers(() => undefined);
    const pending = createWorkerRunner(1500, factory)('while (true) {}', 1, {});
    vi.advanceTimersByTime(1500);
    await expect(pending).resolves.toMatchObject({
      ok: false,
      timedOut: true,
      error: /Stopped after 1.5 s/,
    });
    expect(created[0]?.terminated).toBe(true);
  });

  it('cancels a stale run when aborted (new input arrived)', async () => {
    const { factory, created } = fakeWorkers(() => undefined);
    const controller = new AbortController();
    const pending = createWorkerRunner(5000, factory)('slow()', 1, {}, controller.signal);
    controller.abort();
    await expect(pending).resolves.toEqual({ ok: false, error: 'Cancelled.' });
    expect(created[0]?.terminated).toBe(true);
  });

  it('uses a fresh worker for every run', async () => {
    const { factory, created } = fakeWorkers(() => ({ ok: true, value: 1 }));
    const run = createWorkerRunner(1000, factory);
    await run('return 1', null, {});
    await run('return 1', null, {});
    expect(created).toHaveLength(2);
  });
});
