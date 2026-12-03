import { useEffect } from 'react';
import type { Id } from '../model/types';
import { documentStore } from '../store/documentStore';
import { runScript, widgetRuntime } from './instance';
import { previewValue, type WidgetValue } from './protocol';
import { useRuntime } from './runtime';

/**
 * A Script widget: runs its code (in a time-limited Worker) whenever input
 * arrives, and once on its own when nothing is wired in, then emits the
 * returned value. Newer input cancels a still-running older run.
 */
export function ScriptBody({ nodeId, code }: { nodeId: Id; code: string }) {
  const hasOutput = useRuntime(widgetRuntime, (s) => s.outputs.has(nodeId));
  const output = useRuntime(widgetRuntime, (s) => s.outputs.get(nodeId));
  const busy = useRuntime(widgetRuntime, (s) => s.busy.has(nodeId));

  useEffect(() => {
    let controller: AbortController | null = null;
    const run = (input: WidgetValue, inputs: Record<string, WidgetValue>) => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      widgetRuntime.setBusy(nodeId, true);
      void runScript(code, input, inputs, current.signal).then((result) => {
        if (current.signal.aborted) return; // superseded by newer input
        widgetRuntime.setBusy(nodeId, false);
        if (!result.ok) {
          widgetRuntime.setError(nodeId, result.error);
        } else if (result.value === undefined) {
          widgetRuntime.setError(
            nodeId,
            'The script returned nothing. Use `return` to pass a value on.',
          );
        } else {
          widgetRuntime.setError(nodeId, null);
          widgetRuntime.emit(nodeId, result.value);
        }
      });
    };
    const unregister = widgetRuntime.register(nodeId, run);
    // A script with no incoming wires runs once by itself, so generators like
    // `return [1, 2, 3]` produce output. A wired script waits for its first
    // value instead of running on `undefined` (where `input * 1.18` is NaN).
    const wired = Object.values(documentStore.getState().doc.edges).some(
      (edge) => edge.target === nodeId,
    );
    if (!wired) run(undefined, {});
    return () => {
      unregister();
      controller?.abort();
      widgetRuntime.setBusy(nodeId, false);
    };
  }, [nodeId, code]);

  const lines = code.split('\n');
  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <pre className="m-0 flex-1 overflow-hidden px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-300">
        {lines.slice(0, 8).join('\n')}
        {lines.length > 8 ? '\n…' : ''}
      </pre>
      <div className="flex items-center gap-2 border-t border-white/10 px-3 py-2 text-xs">
        <span className="text-slate-400">{busy ? 'computing' : 'returns'}</span>
        <span
          className="truncate font-mono text-sm font-semibold text-indigo-300"
          data-testid="script-result"
        >
          {hasOutput ? previewValue(output, 40) : '—'}
        </span>
      </div>
    </div>
  );
}
