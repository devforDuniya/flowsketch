import type { WidgetValue } from './protocol';

export type ScriptResult =
  { ok: true; value: WidgetValue } | { ok: false; error: string; timedOut?: boolean };

export type ScriptRunner = (
  code: string,
  input: WidgetValue,
  inputs: Record<string, WidgetValue>,
  signal?: AbortSignal,
) => Promise<ScriptResult>;

export const SCRIPT_TIMEOUT_MS = 1500;

/**
 * Runs inside the Worker. The user's code becomes the body of an *async*
 * function of (input, inputs), so `await fetch(…)` works (e.g. to call an AI
 * API). A result that can't be structured-cloned is reported as an error.
 */
const WORKER_SOURCE = `
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
self.onmessage = async (event) => {
  const { code, input, inputs } = event.data;
  let result;
  try {
    const run = new AsyncFunction('input', 'inputs', '"use strict";\\n' + code);
    result = { ok: true, value: await run(input, inputs) };
  } catch (error) {
    result = { ok: false, error: error instanceof Error ? error.name + ': ' + error.message : String(error) };
  }
  try {
    self.postMessage(result);
  } catch {
    self.postMessage({ ok: false, error: 'The result can’t be passed on (only plain data can travel along a wire).' });
  }
};`;

export interface WorkerLike {
  postMessage: (message: unknown) => void;
  terminate: () => void;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}

let workerUrl: string | null = null;

function createScriptWorker(): WorkerLike {
  if (typeof Worker === 'undefined') throw new Error('Web Workers are unavailable');
  workerUrl ??= URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
  return new Worker(workerUrl, { name: 'flowsketch-script' });
}

function isScriptResult(data: unknown): data is ScriptResult {
  return typeof data === 'object' && data !== null && 'ok' in data;
}

/**
 * Runs widget scripts in a fresh Web Worker per run:
 * - isolation: no DOM, no access to the editor's state;
 * - a hard time limit: the worker is terminated after `timeoutMs`, so an
 *   infinite loop can't freeze the app;
 * - cancellation: aborting (new input arrived) terminates the stale run.
 */
export function createWorkerRunner(
  timeoutMs = SCRIPT_TIMEOUT_MS,
  createWorker: () => WorkerLike = createScriptWorker,
): ScriptRunner {
  return (code, input, inputs, signal) =>
    new Promise<ScriptResult>((resolve) => {
      if (signal?.aborted) {
        resolve({ ok: false, error: 'Cancelled.' });
        return;
      }
      let worker: WorkerLike;
      try {
        worker = createWorker();
      } catch {
        resolve({
          ok: false,
          error: 'Scripts need Web Worker support, which this environment lacks.',
        });
        return;
      }
      let settled = false;
      const finish = (result: ScriptResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
        worker.terminate();
        resolve(result);
      };
      const onAbort = () => {
        finish({ ok: false, error: 'Cancelled.' });
      };
      const timer = setTimeout(() => {
        finish({
          ok: false,
          timedOut: true,
          error: `Stopped after ${timeoutMs / 1000} s. Is there an infinite loop?`,
        });
      }, timeoutMs);
      signal?.addEventListener('abort', onAbort);
      worker.onmessage = (event) => {
        finish(
          isScriptResult(event.data)
            ? event.data
            : { ok: false, error: 'Unexpected result from the script.' },
        );
      };
      worker.onerror = (event) => {
        event.preventDefault();
        finish({ ok: false, error: event.message || 'The script failed to start.' });
      };
      worker.postMessage({ code, input, inputs });
    });
}
