import { documentStore } from '../store/documentStore';
import { createWidgetRuntime } from './runtime';
import { createWorkerRunner } from './scriptRunner';
import { createFlowTimeline } from './timeline';

/** The app's widget runtime, reading the live document. */
export const widgetRuntime = createWidgetRuntime({ getDoc: () => documentStore.getState().doc });

/** Scrub, step and replay through every value the runtime has sent. */
export const flowTimeline = createFlowTimeline(widgetRuntime);

/** Runs Script widgets in time-limited Web Workers. */
export const runScript = createWorkerRunner();

/**
 * Keeps the runtime in step with the document: connecting or removing a
 * wire re-delivers to its target, deleting a widget forgets its output.
 */
export function connectWidgetRuntime(): () => void {
  return documentStore.subscribe((state, previous) => {
    if (state.doc !== previous.doc) widgetRuntime.documentChanged(previous.doc, state.doc);
  });
}
