import { GLASS_SURFACE } from '../editor/ui/glass';
import { ToolbarButton } from '../editor/ui/ToolbarButton';
import { flowTimeline, widgetRuntime } from './instance';
import { useRuntime, type FlowEvent } from './runtime';
import { describeEvent, indexOfSeq } from './timeline';
import { useTimeline } from './timelineHooks';

const iconProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

const StepBackIcon = () => (
  <svg {...iconProps}>
    <path d="M6 5v14M18 6l-8 6 8 6z" fill="currentColor" stroke="none" />
    <path d="M6 5v14" />
  </svg>
);
const StepForwardIcon = () => (
  <svg {...iconProps}>
    <path d="M6 6l8 6-8 6z" fill="currentColor" stroke="none" />
    <path d="M18 5v14" />
  </svg>
);
const ReplayIcon = () => (
  <svg {...iconProps}>
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />
  </svg>
);
const StopIcon = () => (
  <svg {...iconProps}>
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />
  </svg>
);
const ClearIcon = () => (
  <svg {...iconProps}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </svg>
);
const CloseIcon = () => (
  <svg {...iconProps}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

function seconds(event: FlowEvent, first: FlowEvent): string {
  return `${((event.at - first.at) / 1000).toFixed(1)} s`;
}

/**
 * The flow timeline: every value the live widgets have sent, on a scrubber.
 * Drag or step back and the canvas shows the wires and outputs as they were
 * then; Replay sends the values off again in order, with their real timing.
 * Phones stack it under the toolbar; from sm it docks bottom-left, clear of
 * the studio rail and the minimap.
 */
export function TimelineBar() {
  const open = useTimeline((s) => s.open);
  const cursor = useTimeline((s) => s.cursor);
  const replaying = useTimeline((s) => s.replaying);
  const events = useRuntime(widgetRuntime, (s) => s.events);
  if (!open) return null;

  const count = events.length;
  const live = cursor === null;
  const index = live ? count - 1 : indexOfSeq(events, cursor);
  const current = index >= 0 ? events[index] : undefined;
  const first = events[0];

  const status =
    count === 0
      ? 'No values yet. Wire widgets together and every value they send shows up here.'
      : live
        ? `Live · ${count} value${count === 1 ? '' : 's'} recorded`
        : current && first
          ? `${index + 1} of ${count} · ${describeEvent(current)} · ${seconds(current, first)}`
          : '';

  return (
    <section
      aria-label="Flow timeline"
      className="pointer-events-none flex justify-center sm:absolute sm:bottom-4 sm:left-20 sm:w-[min(42rem,calc(100%-19.5rem))]"
    >
      <div
        className={`pointer-events-auto w-full rounded-2xl px-2 py-1.5 text-ink-900 dark:text-ink-100 ${GLASS_SURFACE}`}
      >
        <div className="flex flex-wrap items-center gap-1 sm:flex-nowrap">
          {live ? (
            <span className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-lagoon-700 dark:text-lagoon-300">
              <span aria-hidden="true" className="fs-live-dot size-2 rounded-full bg-lagoon-500" />
              Live
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                flowTimeline.goLive();
              }}
              className="shrink-0 rounded-lg bg-ember-100 px-2 py-1 text-xs font-semibold text-ember-800 hover:bg-ember-200 focus-visible:outline-2 focus-visible:outline-ember-600 dark:bg-ember-500/25 dark:text-ember-100"
            >
              Back to live
            </button>
          )}
          <ToolbarButton
            label="Previous value"
            disabled={count === 0 || index <= 0}
            onClick={() => {
              flowTimeline.step(-1);
            }}
          >
            <StepBackIcon />
          </ToolbarButton>
          <ToolbarButton
            label={replaying ? 'Stop replay' : 'Replay values'}
            pressed={replaying}
            disabled={count === 0}
            onClick={() => {
              if (replaying) flowTimeline.stopReplay();
              else flowTimeline.replay();
            }}
          >
            {replaying ? <StopIcon /> : <ReplayIcon />}
          </ToolbarButton>
          <ToolbarButton
            label="Next value"
            disabled={live}
            onClick={() => {
              flowTimeline.step(1);
            }}
          >
            <StepForwardIcon />
          </ToolbarButton>

          <div className="order-last flex h-8 min-w-0 basis-full items-center px-2 sm:order-none sm:mx-2 sm:h-9 sm:flex-1 sm:basis-auto sm:px-0">
            <input
              type="range"
              aria-label="Flow timeline position"
              aria-valuetext={status}
              min={0}
              max={Math.max(0, count - 1)}
              step={1}
              value={Math.max(0, index)}
              disabled={count === 0}
              onChange={(event) => {
                flowTimeline.seek(Number(event.target.value));
              }}
              className="w-full accent-lagoon-600 disabled:opacity-40"
            />
          </div>

          <ToolbarButton
            label="Clear timeline"
            disabled={count === 0}
            onClick={() => {
              flowTimeline.clear();
            }}
          >
            <ClearIcon />
          </ToolbarButton>
          <ToolbarButton
            label="Close flow timeline"
            shortcut="H"
            onClick={() => {
              flowTimeline.setOpen(false);
            }}
          >
            <CloseIcon />
          </ToolbarButton>
        </div>
        <p
          data-testid="timeline-status"
          className="truncate px-2 pb-0.5 text-xs text-ink-600 dark:text-ink-300"
          title={status}
        >
          {status}
        </p>
        <p aria-live="polite" className="sr-only">
          {live || replaying ? '' : status}
        </p>
      </div>
    </section>
  );
}
