import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { DiagramDoc, Id } from '../model/types';
import { checkValue, type WidgetValue } from './protocol';
import { WIDGET_META } from './types';

/** A value travelling along a wire: drawn as a particle carrying its value. */
export interface Pulse {
  key: number;
  edgeId: Id;
  value: WidgetValue;
  /** performance.now() when it set off. */
  at: number;
}

export const PULSE_MS = 900;
/** The flow timeline keeps this many of the most recent values; older ones drop off. */
export const MAX_FLOW_EVENTS = 500;

/** One value a widget sent, as recorded for the flow timeline. */
export interface FlowEvent {
  /** Increases by one per recorded event, across the whole session. */
  seq: number;
  /** performance.now() when it was sent. */
  at: number;
  sourceId: Id;
  /** The widget's title when it sent the value (it may be renamed or deleted later). */
  sourceLabel: string;
  value: WidgetValue;
  /** The wires it travelled along. */
  edgeIds: readonly Id[];
}
/** More emissions than this per second from one widget is treated as a runaway loop. */
export const MAX_EMITS_PER_SECOND = 100;

export interface RuntimeState {
  /** Latest output of each widget. */
  outputs: ReadonlyMap<Id, WidgetValue>;
  /** Last error per widget (script errors, loop protection, bad output). */
  errors: ReadonlyMap<Id, string>;
  /** Widgets currently computing (scripts). */
  busy: ReadonlySet<Id>;
  pulses: readonly Pulse[];
  /** performance.now() of each widget's most recent arrival (drives the "received" glow). */
  receivedAt: ReadonlyMap<Id, number>;
  /** Every value sent, oldest first, capped at MAX_FLOW_EVENTS: the flow timeline. */
  events: readonly FlowEvent[];
}

/** What a widget receives: the latest value, and every connected input by name. */
export type Receiver = (value: WidgetValue, inputs: Record<string, WidgetValue>) => void;

export interface RuntimeOptions {
  getDoc: () => DiagramDoc;
  now?: () => number;
}

function sameValue(a: WidgetValue, b: WidgetValue): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/**
 * The dataflow engine behind live widgets.
 *
 * An edge from widget A to widget B is a wire: when A emits, the value is
 * stored as A's output and delivered to B (if B accepts input) together
 * with everything else wired into B. Each delivery records a pulse for the
 * canvas to animate. Receivers are registered by the widget components
 * (an iframe bridge, or the script runner).
 *
 * Safety: values are validated; an output identical to the previous one
 * doesn't propagate (so A↔B echo loops settle); and a widget emitting more
 * than MAX_EMITS_PER_SECOND is paused with an error, which stops runaway
 * feedback loops whose values keep changing.
 */
export function createWidgetRuntime({ getDoc, now = () => performance.now() }: RuntimeOptions) {
  const store = createStore<RuntimeState>()(() => ({
    outputs: new Map(),
    errors: new Map(),
    busy: new Set(),
    pulses: [],
    receivedAt: new Map(),
    events: [],
  }));
  const receivers = new Map<Id, Receiver>();
  const lastEmitAt = new Map<Id, number>();
  const emitTimes = new Map<Id, number[]>();
  let pulseKey = 0;
  let eventSeq = 0;

  const update = (patch: Partial<RuntimeState>) => {
    store.setState(patch);
  };

  const setError = (id: Id, error: string | null) => {
    const errors = new Map(store.getState().errors);
    if (error === null) {
      if (!errors.has(id)) return;
      errors.delete(id);
    } else {
      errors.set(id, error);
    }
    update({ errors });
  };

  const setBusy = (id: Id, busy: boolean) => {
    const current = store.getState().busy;
    if (current.has(id) === busy) return;
    const next = new Set(current);
    if (busy) next.add(id);
    else next.delete(id);
    update({ busy: next });
  };

  /** Inputs wired into a widget, named by their source widget's title. */
  const inputsFor = (
    targetId: Id,
  ): { value: WidgetValue; inputs: Record<string, WidgetValue> } | null => {
    const doc = getDoc();
    const { outputs } = store.getState();
    const inputs: Record<string, WidgetValue> = {};
    let latest: { value: WidgetValue; at: number } | null = null;
    for (const edge of Object.values(doc.edges)) {
      if (edge.target !== targetId || !outputs.has(edge.source)) continue;
      const source = doc.nodes[edge.source];
      if (!source?.widget) continue;
      const value = outputs.get(edge.source);
      const base = source.label.trim() || 'input';
      let name = base;
      for (let n = 2; name in inputs; n++) name = `${base} ${n}`;
      inputs[name] = value;
      const at = lastEmitAt.get(edge.source) ?? 0;
      if (!latest || at >= latest.at) latest = { value, at };
    }
    return latest ? { value: latest.value, inputs } : null;
  };

  const deliver = (targetId: Id) => {
    const receiver = receivers.get(targetId);
    const payload = inputsFor(targetId);
    if (!receiver || !payload) return;
    update({ receivedAt: new Map(store.getState().receivedAt).set(targetId, now()) });
    receiver(payload.value, payload.inputs);
  };

  const isRunaway = (id: Id): boolean => {
    const t = now();
    const recent = (emitTimes.get(id) ?? []).filter((time) => t - time < 1000);
    recent.push(t);
    emitTimes.set(id, recent);
    return recent.length > MAX_EMITS_PER_SECOND;
  };

  const emit = (sourceId: Id, value: WidgetValue): boolean => {
    const doc = getDoc();
    const source = doc.nodes[sourceId];
    if (!source?.widget) return false;
    const check = checkValue(value);
    if (!check.ok) {
      setError(sourceId, check.error);
      return false;
    }
    const { outputs } = store.getState();
    if (outputs.has(sourceId) && sameValue(outputs.get(sourceId), value)) return false;
    if (isRunaway(sourceId)) {
      setError(
        sourceId,
        `Paused: this widget emitted more than ${MAX_EMITS_PER_SECOND} values in a second (a feedback loop?).`,
      );
      return false;
    }
    lastEmitAt.set(sourceId, now());
    const at = now();
    const outgoing = Object.values(doc.edges).filter((edge) => {
      if (edge.source !== sourceId) return false;
      const target = doc.nodes[edge.target];
      return target?.widget !== undefined && WIDGET_META[target.widget.type].accepts;
    });
    const event: FlowEvent = {
      seq: ++eventSeq,
      at,
      sourceId,
      sourceLabel: source.label.trim() || 'Widget',
      value,
      edgeIds: outgoing.map((edge) => edge.id),
    };
    const { events } = store.getState();
    update({
      outputs: new Map(outputs).set(sourceId, value),
      events:
        events.length >= MAX_FLOW_EVENTS
          ? [...events.slice(events.length - MAX_FLOW_EVENTS + 1), event]
          : [...events, event],
      pulses: [
        ...store.getState().pulses.filter((pulse) => at - pulse.at < PULSE_MS),
        ...outgoing.map((edge) => ({ key: ++pulseKey, edgeId: edge.id, value, at })),
      ],
    });
    // A successful output clears any earlier error, including a loop pause
    // once the widget has calmed down.
    if (store.getState().errors.has(sourceId)) setError(sourceId, null);
    for (const edge of outgoing) deliver(edge.target);
    return true;
  };

  const register = (id: Id, receiver: Receiver): (() => void) => {
    receivers.set(id, receiver);
    // A widget that (re)mounts gets whatever is already on its wires.
    deliver(id);
    return () => {
      if (receivers.get(id) === receiver) receivers.delete(id);
    };
  };

  /** Keeps the runtime in step with the drawing: rewired targets re-receive, deleted widgets are forgotten. */
  const documentChanged = (previous: DiagramDoc, next: DiagramDoc) => {
    if (previous.edges === next.edges && previous.nodes === next.nodes) return;
    const touched = new Set<Id>();
    for (const [id, edge] of Object.entries(next.edges)) {
      if (previous.edges[id] !== edge) touched.add(edge.target);
    }
    for (const [id, edge] of Object.entries(previous.edges)) {
      if (!(id in next.edges)) touched.add(edge.target);
    }
    const state = store.getState();
    const removed = [...state.outputs.keys()].filter((id) => !next.nodes[id]?.widget);
    if (removed.length > 0) {
      const outputs = new Map(state.outputs);
      const errors = new Map(state.errors);
      for (const id of removed) {
        outputs.delete(id);
        errors.delete(id);
        lastEmitAt.delete(id);
      }
      update({ outputs, errors });
    }
    for (const id of touched) {
      if (next.nodes[id]?.widget) deliver(id);
    }
  };

  return {
    store,
    emit,
    register,
    setError,
    setBusy,
    inputsFor,
    documentChanged,
    /** Forgets the recorded timeline; live outputs stay. */
    clearHistory() {
      update({ events: [] });
    },
    reset() {
      receivers.clear();
      lastEmitAt.clear();
      emitTimes.clear();
      update({
        outputs: new Map(),
        errors: new Map(),
        busy: new Set(),
        pulses: [],
        receivedAt: new Map(),
        events: [],
      });
    },
  };
}

export type WidgetRuntime = ReturnType<typeof createWidgetRuntime>;

export function useRuntime<T>(runtime: WidgetRuntime, selector: (state: RuntimeState) => T): T {
  return useStore(runtime.store, selector);
}
