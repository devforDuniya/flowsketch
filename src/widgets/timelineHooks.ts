import { useStore } from 'zustand';
import type { Id } from '../model/types';
import { flowTimeline, widgetRuntime } from './instance';
import type { WidgetValue } from './protocol';
import { useRuntime, type FlowEvent } from './runtime';
import { indexOfSeq, outputsAt, type TimelineState } from './timeline';

export function useTimeline<T>(selector: (state: TimelineState) => T): T {
  return useStore(flowTimeline.store, selector);
}

/**
 * A widget's output as the canvas should show it: the live value, or, while
 * the timeline is looking at history, the value it had at that moment.
 */
export function useShownOutput(id: Id): { has: boolean; value: WidgetValue } {
  const cursor = useTimeline((s) => s.cursor);
  const has = useRuntime(widgetRuntime, (s) =>
    cursor === null ? s.outputs.has(id) : outputsAt(s.events, indexOfSeq(s.events, cursor)).has(id),
  );
  const value = useRuntime(widgetRuntime, (s) =>
    cursor === null ? s.outputs.get(id) : outputsAt(s.events, indexOfSeq(s.events, cursor)).get(id),
  );
  return { has, value };
}

/** The event the timeline is on while viewing history; null when live. */
export function useHistoryEvent(): FlowEvent | null {
  const cursor = useTimeline((s) => s.cursor);
  return useRuntime(widgetRuntime, (s) =>
    cursor === null ? null : (s.events[indexOfSeq(s.events, cursor)] ?? null),
  );
}
