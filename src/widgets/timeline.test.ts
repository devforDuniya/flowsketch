import { describe, expect, it } from 'vitest';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { createWidgetRuntime } from './runtime';
import {
  createFlowTimeline,
  indexOfSeq,
  outputsAt,
  REPLAY_END_HOLD_MS,
  REPLAY_MAX_GAP_MS,
  REPLAY_MIN_GAP_MS,
} from './timeline';
import type { WidgetType } from './types';

function widget(id: string, type: WidgetType): DiagramNode {
  return {
    id,
    x: 0,
    y: 0,
    width: 200,
    height: 120,
    label: id,
    shape: 'rounded',
    fill: 'white',
    widget: { type },
  };
}

/** calc → tax → total, with a clock and timers the test drives by hand. */
function setup() {
  const nodes = [widget('calc', 'calculator'), widget('tax', 'script'), widget('total', 'display')];
  const doc: DiagramDoc = {
    version: 2,
    nodes: Object.fromEntries(nodes.map((n) => [n.id, n])),
    nodeOrder: nodes.map((n) => n.id),
    edges: {
      w0: { id: 'w0', source: 'calc', sourcePort: 'right', target: 'tax', targetPort: 'left' },
      w1: { id: 'w1', source: 'tax', sourcePort: 'right', target: 'total', targetPort: 'left' },
    },
  };
  let time = 0;
  const runtime = createWidgetRuntime({ getDoc: () => doc, now: () => time });
  const timers: { run: () => void; at: number }[] = [];
  const timeline = createFlowTimeline(runtime, {
    now: () => time,
    setTimer: (run, ms) => {
      const timer = { run, at: time + ms };
      timers.push(timer);
      return timer;
    },
    clearTimer: (handle) => {
      timers.splice(timers.indexOf(handle as (typeof timers)[number]), 1);
    },
  });
  /** Advances the clock, firing due timers in order. */
  const advance = (ms: number) => {
    const end = time + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at);
      const next = timers[0];
      if (!next || next.at > end) break;
      timers.shift();
      time = next.at;
      next.run();
    }
    time = end;
  };
  const sendAt = (ms: number, id: string, value: number) => {
    time = ms;
    runtime.emit(id, value);
  };
  return { runtime, timeline, advance, sendAt, timers };
}

const state = (t: ReturnType<typeof setup>['timeline']) => t.store.getState();

describe('flow timeline', () => {
  it('starts closed and live', () => {
    const { timeline } = setup();
    expect(state(timeline)).toMatchObject({ open: false, cursor: null, replaying: false });
  });

  it('outputsAt rebuilds every widget output as it was after a given value', () => {
    const { runtime, sendAt } = setup();
    sendAt(0, 'calc', 6);
    sendAt(100, 'tax', 7.08);
    sendAt(200, 'calc', 42);
    const { events } = runtime.store.getState();
    expect([...outputsAt(events, 0)]).toEqual([['calc', 6]]);
    expect([...outputsAt(events, 1)]).toEqual([
      ['calc', 6],
      ['tax', 7.08],
    ]);
    expect(outputsAt(events, 2).get('calc')).toBe(42);
    // Same inputs give the same map, so React selectors stay stable.
    expect(outputsAt(events, 2)).toBe(outputsAt(events, 2));
  });

  it('indexOfSeq finds an event by seq and clamps once it has dropped off', () => {
    const { runtime, sendAt } = setup();
    sendAt(0, 'calc', 1);
    sendAt(10, 'calc', 2);
    const { events } = runtime.store.getState();
    const [first = 0, second = 0] = events.map((e) => e.seq);
    expect(indexOfSeq(events, second)).toBe(1);
    expect(indexOfSeq(events, first - 5)).toBe(0);
    expect(indexOfSeq([], 3)).toBe(-1);
  });

  it('seek and step move through history; stepping past the newest returns to live', () => {
    const { runtime, timeline, sendAt } = setup();
    sendAt(0, 'calc', 6);
    sendAt(100, 'tax', 7.08);
    sendAt(200, 'calc', 42);
    const seqs = runtime.store.getState().events.map((e) => e.seq);

    expect(timeline.step(1)).toBe(false); // already live
    timeline.step(-1); // first step back lands on the newest value
    expect(state(timeline).cursor).toBe(seqs[2]);
    timeline.step(-1);
    expect(state(timeline).cursor).toBe(seqs[1]);
    timeline.seek(-10);
    expect(state(timeline).cursor).toBe(seqs[0]);
    timeline.step(-1);
    expect(state(timeline).cursor).toBe(seqs[0]);
    timeline.seek(99);
    expect(state(timeline).cursor).toBe(seqs[2]);
    timeline.step(1);
    expect(state(timeline).cursor).toBeNull();
  });

  it('a value sent while looking at history does not move the cursor', () => {
    const { runtime, timeline, sendAt } = setup();
    sendAt(0, 'calc', 1);
    sendAt(10, 'calc', 2);
    timeline.seek(0);
    const seq = state(timeline).cursor;
    sendAt(20, 'calc', 3);
    expect(state(timeline).cursor).toBe(seq);
    expect(runtime.store.getState().outputs.get('calc')).toBe(3); // live keeps running
  });

  it('with nothing recorded, seek, step and replay do nothing', () => {
    const { timeline } = setup();
    expect(timeline.seek(0)).toBe(false);
    expect(timeline.step(-1)).toBe(false);
    expect(timeline.replay()).toBe(false);
    expect(state(timeline).cursor).toBeNull();
  });

  it('replay sends each value off again along its wires, with real gaps clamped to a watchable range', () => {
    const { runtime, timeline, advance, sendAt } = setup();
    sendAt(0, 'calc', 6);
    sendAt(10, 'tax', 7.08); // 10 ms later: replay stretches to the minimum gap
    sendAt(5000, 'calc', 42); // 5 s later: replay squeezes to the maximum gap
    const seqs = runtime.store.getState().events.map((e) => e.seq);

    expect(timeline.replay()).toBe(true);
    expect(state(timeline)).toMatchObject({ replaying: true, cursor: seqs[0] });
    expect(state(timeline).pulses.map((p) => [p.edgeId, p.value])).toEqual([['w0', 6]]);

    advance(REPLAY_MIN_GAP_MS - 1);
    expect(state(timeline).cursor).toBe(seqs[0]);
    advance(1);
    expect(state(timeline).cursor).toBe(seqs[1]);
    expect(state(timeline).pulses.at(-1)).toMatchObject({ edgeId: 'w1', value: 7.08 });

    advance(REPLAY_MAX_GAP_MS);
    expect(state(timeline).cursor).toBe(seqs[2]);

    advance(REPLAY_END_HOLD_MS);
    expect(state(timeline)).toMatchObject({ replaying: false, cursor: null });
  });

  it('replay starts from the cursor when looking at history', () => {
    const { runtime, timeline, sendAt } = setup();
    sendAt(0, 'calc', 6);
    sendAt(100, 'tax', 7.08);
    sendAt(200, 'calc', 42);
    timeline.seek(1);
    timeline.replay();
    expect(state(timeline).cursor).toBe(runtime.store.getState().events[1]?.seq);
  });

  it('seeking, going live or closing stops a replay', () => {
    const { timeline, timers, sendAt } = setup();
    sendAt(0, 'calc', 6);
    sendAt(100, 'calc', 7);
    timeline.replay();
    timeline.seek(1);
    expect(state(timeline).replaying).toBe(false);
    expect(timers).toHaveLength(0);

    timeline.setOpen(true);
    timeline.replay();
    timeline.setOpen(false);
    expect(state(timeline)).toMatchObject({ open: false, replaying: false, cursor: null });
    expect(timers).toHaveLength(0);
  });

  it('clear empties the recorded timeline and returns to live', () => {
    const { runtime, timeline, sendAt } = setup();
    sendAt(0, 'calc', 6);
    timeline.seek(0);
    timeline.clear();
    expect(runtime.store.getState().events).toEqual([]);
    expect(state(timeline).cursor).toBeNull();
  });
});
