import { memo } from 'react';
import type { DiagramNode } from '../model/types';
import { widgetRuntime } from './instance';
import { previewValue } from './protocol';
import { useRuntime } from './runtime';
import { useHistoryEvent, useShownOutput, useTimeline } from './timelineHooks';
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
  const { has: hasOutput, value: output } = useShownOutput(node.id);
  const inHistory = useTimeline((s) => s.cursor !== null);
  const sentNow = useHistoryEvent()?.sourceId === node.id;
  const error = useRuntime(widgetRuntime, (s) => s.errors.get(node.id));
  const busy = useRuntime(widgetRuntime, (s) => s.busy.has(node.id));
  const receivedAt = useRuntime(widgetRuntime, (s) => s.receivedAt.get(node.id));

  return (
    <foreignObject x={0} y={0} width={node.width} height={node.height} className="overflow-visible">
      <div
        data-widget-type={spec.type}
        data-busy={busy || undefined}
        data-error={error ? true : undefined}
        data-sent={sentNow || undefined}
        className={[
          'fs-widget relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white/95 shadow-xl shadow-ink-900/10 backdrop-blur',
          'dark:bg-ink-900/95 dark:shadow-black/40',
          error
            ? 'border-red-400 dark:border-red-500/70'
            : selected
              ? 'border-ember-500'
              : 'border-ink-200 dark:border-white/10',
          sentNow ? 'ring-4 ring-lagoon-400/60' : selected ? 'ring-2 ring-ember-500/40' : '',
        ].join(' ')}
      >
        {/* Re-keyed on each arrival so the glow animation restarts. */}
        {receivedAt !== undefined && (
          <span key={receivedAt} aria-hidden="true" className="fs-widget-received" />
        )}
        {busy && <span aria-hidden="true" className="fs-widget-busy" />}

        <div
          className="flex shrink-0 cursor-move items-center gap-2 border-b border-ink-200/80 bg-gradient-to-b from-ink-50 to-white px-3 dark:border-white/10 dark:from-ink-800/80 dark:to-ink-900/80"
          style={{ height: HEADER }}
        >
          <span className="grid size-6 place-items-center rounded-lg bg-ember-500/10 text-ember-600 dark:text-ember-300">
            <WidgetIcon type={spec.type} size={14} />
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink-800 dark:text-ink-100">
            {node.label}
          </span>
          <span className="text-[10px] font-medium tracking-wide text-ink-400 uppercase">
            {meta.name}
          </span>
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${error ? 'bg-red-500' : busy ? 'animate-pulse bg-saffron-400' : 'fs-live-dot bg-lagoon-500'}`}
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
          {inHistory && (
            // History view: the app inside keeps its live state (an iframe
            // can't be rewound), so dim it and say what the wires held then.
            <div
              data-testid="widget-history"
              className="pointer-events-none absolute inset-0 grid place-items-center bg-ink-50/80 dark:bg-ink-950/80"
            >
              <span className="rounded-full border border-lagoon-500/40 bg-white px-3 py-1 text-xs font-medium text-ink-700 shadow-sm dark:bg-ink-900 dark:text-ink-200">
                {meta.emits ? 'output then: ' : 'app shows its live state'}
                {meta.emits && (
                  <span className="font-mono font-semibold text-lagoon-700 dark:text-lagoon-300">
                    {hasOutput ? previewValue(output, 18) : 'none yet'}
                  </span>
                )}
              </span>
            </div>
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
          className="flex shrink-0 items-center gap-2 border-t border-ink-200/80 px-3 text-xs dark:border-white/10"
          style={{ height: FOOTER }}
        >
          {error ? (
            <span className="truncate text-red-700 dark:text-red-300" role="status" title={error}>
              {error}
            </span>
          ) : meta.emits ? (
            <>
              <span className="text-ink-500 dark:text-ink-400">output</span>
              <span
                data-testid="widget-output"
                className="truncate rounded-md bg-ember-500/10 px-1.5 py-0.5 font-mono font-semibold text-ember-700 dark:text-ember-200"
              >
                {hasOutput ? previewValue(output, 32) : 'none yet'}
              </span>
            </>
          ) : (
            <span className="text-ink-500 dark:text-ink-400">
              {receivedAt === undefined ? 'waiting for input' : 'receiving'}
            </span>
          )}
          {spec.type === 'url' && spec.url && !error && (
            <a
              href={spec.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto shrink-0 text-ember-600 hover:underline dark:text-ember-300"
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
