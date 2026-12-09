import { createStore } from 'zustand/vanilla';
import type { Id } from '../model/types';
import { previewValue, type WidgetValue } from './protocol';
import type { FlowEvent, Pulse, WidgetRuntime } from './runtime';

/** Replay keeps real gaps between values, squeezed into this range so it's watchable. */
export const REPLAY_MIN_GAP_MS = 350;
export const REPLAY_MAX_GAP_MS = 1100;
/** After the last value, replay holds this long before returning to live. */
export const REPLAY_END_HOLD_MS = 900;

export interface TimelineState {
  /** The timeline bar is showing. */
  open: boolean;
  /**
   * The event being looked at, by seq (stable while old events drop off the
   * cap). null means live: the canvas shows the latest values.
   */
  cursor: number | null;
  replaying: boolean;
  /** Particles for replayed values, drawn like live ones. */
  pulses: readonly Pulse[];
}

/** Index of the event with this seq, or of the nearest one still kept. */
export function indexOfSeq(events: readonly FlowEvent[], seq: number): number {
  const first = events[0];
  if (!first) return -1;
  // Seqs increase by one, so this is exact unless the event fell off the cap.
  return Math.min(events.length - 1, Math.max(0, seq - first.seq));
}

let cache: { events: readonly FlowEvent[]; index: number; outputs: Map<Id, WidgetValue> } | null =
  null;

/** Each widget's output as it was right after event `index`. */
export function outputsAt(
  events: readonly FlowEvent[],
  index: number,
): ReadonlyMap<Id, WidgetValue> {
  if (cache?.events === events && cache.index === index) return cache.outputs;
  const outputs = new Map<Id, WidgetValue>();
  for (const event of events.slice(0, Math.max(0, index + 1))) {
    outputs.set(event.sourceId, event.value);
  }
  cache = { events, index, outputs };
  return outputs;
}

interface TimelineOptions {
  now?: () => number;
  setTimer?: (run: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

/**
 * The flow timeline: scrub, step and replay through every value the widget
 * runtime has recorded. Looking at history never changes the live runtime;
 * the canvas just shows wires and outputs as they were at the cursor.
 */
export function createFlowTimeline(
  runtime: WidgetRuntime,
  {
    now = () => performance.now(),
    setTimer = (run, ms) => setTimeout(run, ms),
    clearTimer = (handle) => {
      clearTimeout(handle as ReturnType<typeof setTimeout>);
    },
  }: TimelineOptions = {},
) {
  const store = createStore<TimelineState>()(() => ({
    open: false,
    cursor: null,
    replaying: false,
    pulses: [],
  }));
  let timer: unknown = null;
  let pulseKey = 0;
  const events = () => runtime.store.getState().events;

  const stopReplay = () => {
    if (timer !== null) clearTimer(timer);
    timer = null;
    if (store.getState().replaying) store.setState({ replaying: false });
  };

  /** Index the cursor is on; live counts as the last event. */
  const currentIndex = (): number => {
    const list = events();
    const { cursor } = store.getState();
    return cursor === null ? list.length - 1 : indexOfSeq(list, cursor);
  };

  const seek = (index: number): boolean => {
    stopReplay();
    const list = events();
    if (list.length === 0) return false;
    const clamped = Math.min(list.length - 1, Math.max(0, Math.round(index)));
    const target = list[clamped];
    if (!target) return false;
    store.setState({ cursor: target.seq });
    return true;
  };

  const goLive = () => {
    stopReplay();
    store.setState({ cursor: null, pulses: [] });
  };

  return {
    store,
    currentIndex,
    seek,
    goLive,
    stopReplay,
    /**
     * Moves one value back or forward. Live counts as the spot just after
     * the newest value, so the first step back lands on the newest one;
     * stepping past it returns to live.
     */
    step(delta: number): boolean {
      const list = events();
      if (list.length === 0) return false;
      const { cursor } = store.getState();
      if (cursor === null && delta > 0) return false;
      const next = (cursor === null ? list.length : currentIndex()) + delta;
      if (next > list.length - 1) {
        goLive();
        return true;
      }
      return seek(next);
    },
    setOpen(open: boolean) {
      if (open) store.setState({ open: true });
      else {
        goLive();
        store.setState({ open: false });
      }
    },
    /**
     * Replays from the cursor (or from the start when live or at the end):
     * each value is sent off along its wires again as a particle, with the
     * real gaps between them, then the canvas returns to live.
     */
    replay(): boolean {
      stopReplay();
      const list = events();
      if (list.length === 0) return false;
      const here = currentIndex();
      const start = store.getState().cursor === null || here >= list.length - 1 ? 0 : here;
      store.setState({ replaying: true, pulses: [] });
      const show = (i: number) => {
        const event = list[i];
        if (!event) return;
        const at = now();
        store.setState({
          cursor: event.seq,
          pulses: [
            ...store.getState().pulses.filter((pulse) => at - pulse.at < REPLAY_MAX_GAP_MS * 2),
            // Negative keys never collide with live pulses drawn alongside.
            ...event.edgeIds.map((edgeId) => ({
              key: -++pulseKey,
              edgeId,
              value: event.value,
              at,
            })),
          ],
        });
        const next = list[i + 1];
        timer = next
          ? setTimer(
              () => {
                show(i + 1);
              },
              Math.min(REPLAY_MAX_GAP_MS, Math.max(REPLAY_MIN_GAP_MS, next.at - event.at)),
            )
          : setTimer(() => {
              timer = null;
              store.setState({ replaying: false, cursor: null });
            }, REPLAY_END_HOLD_MS);
      };
      show(start);
      return true;
    },
    /** Empties the recorded timeline and returns to live. */
    clear() {
      goLive();
      runtime.clearHistory();
    },
    reset() {
      stopReplay();
      store.setState({ open: false, cursor: null, replaying: false, pulses: [] });
    },
  };
}

export type FlowTimeline = ReturnType<typeof createFlowTimeline>;

/** "Calculator sent 42 along 1 wire", for the timeline label and screen readers. */
export function describeEvent(event: FlowEvent): string {
  const wires = event.edgeIds.length;
  const along = wires === 0 ? '' : ` along ${wires} wire${wires === 1 ? '' : 's'}`;
  return `${event.sourceLabel} sent ${previewValue(event.value, 28)}${along}`;
}
