import { memo } from 'react';
import type { DiagramNode } from '../model/types';
import { widgetRuntime } from './instance';
import { previewValue } from './protocol';
import { useRuntime } from './runtime';
import { ScriptBody } from './ScriptBody';
import { WIDGET_META, type WidgetSpec } from './types';
import { WidgetFrame } from './WidgetFrame';
import { WidgetIcon } from './WidgetIcon';

const HEADER = 36;
const FOOTER = 30;

/**
 * A live widget drawn inside the SVG canvas via <foreignObject>, so it pans,
 * zooms, drags, connects and undoes exactly like any other node.
 *
 * - The header is the drag handle (events bubble to the node's <g>).
 * - While the widget isn't selected, a transparent shield covers the app so
 *   clicks select/drag it and the wheel still pans the canvas; once selected
 *   you interact with the app itself.
 * - Status: a pulsing dot while live, a shimmer while computing, red on error;
 *   the frame glows whenever data arrives; the footer shows the latest output.
 */
export const WidgetCard = memo(function WidgetCard({
  node,
  spec,
  selected,
}: {
  node: DiagramNode;
  spec: WidgetSpec;
  selected: boolean;
}) {
  const meta = WIDGET_META[spec.type];
  const hasOutput = useRuntime(widgetRuntime, (s) => s.outputs.has(node.id));
  const output = useRuntime(widgetRuntime, (s) => s.outputs.get(node.id));
  const error = useRuntime(widgetRuntime, (s) => s.errors.get(node.id));
  const busy = useRuntime(widgetRuntime, (s) => s.busy.has(node.id));
  const receivedAt = useRuntime(widgetRuntime, (s) => s.receivedAt.get(node.id));

  return (
    <foreignObject x={0} y={0} width={node.width} height={node.height} className="overflow-visible">
      <div
        data-widget-type={spec.type}
        data-busy={busy || undefined}
        data-error={error ? true : undefined}
        className={[
          'fs-widget relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white/95 shadow-xl shadow-slate-900/10 backdrop-blur',
          'dark:bg-slate-900/95 dark:shadow-black/40',
          error
            ? 'border-red-400 dark:border-red-500/70'
            : selected
              ? 'border-indigo-500'
              : 'border-slate-200 dark:border-white/10',
          selected ? 'ring-2 ring-indigo-500/40' : '',
        ].join(' ')}
      >
        {/* Re-keyed on each arrival so the glow animation restarts. */}
        {receivedAt !== undefined && (
          <span key={receivedAt} aria-hidden="true" className="fs-widget-received" />
        )}
        {busy && <span aria-hidden="true" className="fs-widget-busy" />}

        <div
          className="flex shrink-0 cursor-move items-center gap-2 border-b border-slate-200/80 bg-gradient-to-b from-slate-50 to-white px-3 dark:border-white/10 dark:from-slate-800/80 dark:to-slate-900/80"
          style={{ height: HEADER }}
        >
          <span className="grid size-6 place-items-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
            <WidgetIcon type={spec.type} size={14} />
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">
            {node.label}
          </span>
          <span className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">
            {meta.name}
          </span>
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${error ? 'bg-red-500' : busy ? 'animate-pulse bg-amber-400' : 'fs-live-dot bg-emerald-500'}`}
          />
        </div>

        <div className="relative min-h-0 flex-1">
          {spec.type === 'script' ? (
            <ScriptBody nodeId={node.id} code={spec.code ?? ''} />
          ) : (
            <WidgetFrame
              nodeId={node.id}
              spec={spec}
              title={`${node.label} (${meta.name} widget)`}
            />
          )}
          {!selected && (
            <div
              className="absolute inset-0 cursor-move"
              title="Click to select; then use the app"
              data-testid="widget-shield"
            />
          )}
        </div>

        <div
          className="flex shrink-0 items-center gap-2 border-t border-slate-200/80 px-3 text-xs dark:border-white/10"
          style={{ height: FOOTER }}
        >
          {error ? (
            <span className="truncate text-red-700 dark:text-red-300" role="status" title={error}>
              {error}
            </span>
          ) : meta.emits ? (
            <>
              <span className="text-slate-500 dark:text-slate-400">output</span>
              <span
                data-testid="widget-output"
                className="truncate rounded-md bg-indigo-500/10 px-1.5 py-0.5 font-mono font-semibold text-indigo-700 dark:text-indigo-200"
              >
                {hasOutput ? previewValue(output, 32) : 'none yet'}
              </span>
            </>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              {receivedAt === undefined ? 'waiting for input' : 'receiving'}
            </span>
          )}
          {spec.type === 'url' && spec.url && !error && (
            <a
              href={spec.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto shrink-0 text-indigo-600 hover:underline dark:text-indigo-300"
              title="If the page stays blank, the site doesn't allow embedding"
            >
              Open ↗
            </a>
          )}
        </div>
      </div>
    </foreignObject>
  );
});
