import { describe, expect, it, vi } from 'vitest';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { createWidgetRuntime, MAX_EMITS_PER_SECOND } from './runtime';
import type { WidgetType } from './types';

function widget(id: string, type: WidgetType, label = id): DiagramNode {
  return {
    id,
    x: 0,
    y: 0,
    width: 200,
    height: 120,
    label,
    shape: 'rounded',
    fill: 'white',
    widget: { type },
  };
}

function setup(nodes: DiagramNode[], wires: [string, string][]) {
  let doc: DiagramDoc = {
    version: 2,
    nodes: Object.fromEntries(nodes.map((n) => [n.id, n])),
    nodeOrder: nodes.map((n) => n.id),
    edges: Object.fromEntries(
      wires.map(([s, t], i) => [
        `w${i}`,
        { id: `w${i}`, source: s, sourcePort: 'right', target: t, targetPort: 'left' },
      ]),
    ),
  };
  let time = 1000;
  const runtime = createWidgetRuntime({ getDoc: () => doc, now: () => time });
  return {
    runtime,
    advance: (ms: number) => (time += ms),
    setDoc: (next: DiagramDoc) => {
      const previous = doc;
      doc = next;
      runtime.documentChanged(previous, next);
    },
    doc: () => doc,
  };
}

describe('widget runtime', () => {
  it('delivers an output along a wire to the next widget, with inputs named by source title', () => {
    const { runtime } = setup(
      [widget('calc', 'calculator', 'Calculator'), widget('show', 'display')],
      [['calc', 'show']],
    );
    const received = vi.fn();
    runtime.register('show', received);
    expect(runtime.emit('calc', 42)).toBe(true);
    expect(received).toHaveBeenCalledWith(42, { Calculator: 42 });
    expect(runtime.store.getState().outputs.get('calc')).toBe(42);
  });

  it('records a pulse per wire so the canvas can animate the value travelling', () => {
    const { runtime } = setup(
      [widget('a', 'number'), widget('b', 'display'), widget('c', 'chart')],
      [
        ['a', 'b'],
        ['a', 'c'],
      ],
    );
    runtime.emit('a', 7);
    expect(runtime.store.getState().pulses.map((p) => [p.edgeId, p.value])).toEqual([
      ['w0', 7],
      ['w1', 7],
    ]);
  });

  it('chains through several widgets (calculator → script → display)', () => {
    const { runtime } = setup(
      [widget('calc', 'calculator'), widget('tax', 'script'), widget('show', 'display')],
      [
        ['calc', 'tax'],
        ['tax', 'show'],
      ],
    );
    const shown = vi.fn();
    runtime.register('tax', (value) => runtime.emit('tax', (value as number) * 1.2));
    runtime.register('show', shown);
    runtime.emit('calc', 100);
    expect(shown).toHaveBeenLastCalledWith(120, { tax: 120 });
  });

  it('gives a widget with several inputs all of them, plus the most recent as `input`', () => {
    const { runtime, advance } = setup(
      [widget('x', 'number', 'Price'), widget('y', 'number', 'Quantity'), widget('s', 'script')],
      [
        ['x', 's'],
        ['y', 's'],
      ],
    );
    const received = vi.fn();
    runtime.register('s', received);
    runtime.emit('x', 9.5);
    advance(10);
    runtime.emit('y', 3);
    expect(received).toHaveBeenLastCalledWith(3, { Price: 9.5, Quantity: 3 });
  });

  it('gives duplicate source titles distinct input names', () => {
    const { runtime } = setup(
      [widget('a', 'number', 'Value'), widget('b', 'number', 'Value'), widget('s', 'script')],
      [
        ['a', 's'],
        ['b', 's'],
      ],
    );
    const received = vi.fn();
    runtime.register('s', received);
    runtime.emit('a', 1);
    runtime.emit('b', 2);
    expect(received).toHaveBeenLastCalledWith(2, { Value: 1, 'Value 2': 2 });
  });

  it('does not deliver to widgets that do not accept input', () => {
    const { runtime } = setup([widget('a', 'number'), widget('b', 'number')], [['a', 'b']]);
    const received = vi.fn();
    runtime.register('b', received);
    runtime.emit('a', 1);
    expect(received).not.toHaveBeenCalled();
    expect(runtime.store.getState().pulses).toHaveLength(0);
  });

  it('a widget registering later receives what is already on its wires', () => {
    const { runtime } = setup([widget('a', 'number'), widget('b', 'display')], [['a', 'b']]);
    runtime.emit('a', 5);
    const received = vi.fn();
    runtime.register('b', received);
    expect(received).toHaveBeenCalledWith(5, { a: 5 });
  });

  it('does not re-propagate an identical value, so echo loops settle', () => {
    const { runtime } = setup(
      [widget('a', 'script'), widget('b', 'script')],
      [
        ['a', 'b'],
        ['b', 'a'],
      ],
    );
    const toB = vi.fn((value: unknown) => runtime.emit('b', value));
    const toA = vi.fn((value: unknown) => runtime.emit('a', value));
    runtime.register('b', toB);
    runtime.register('a', toA);
    runtime.emit('a', 'ping');
    expect(toB).toHaveBeenCalledTimes(1);
    expect(toA).toHaveBeenCalledTimes(1);
  });

  it('pauses a widget that emits too fast (runaway feedback loop) with an error', () => {
    const { runtime } = setup([widget('a', 'script'), widget('b', 'display')], [['a', 'b']]);
    for (let i = 0; i <= MAX_EMITS_PER_SECOND; i++) runtime.emit('a', i);
    expect(runtime.emit('a', 'one more')).toBe(false);
    expect(runtime.store.getState().errors.get('a')).toMatch(/Paused/);
  });

  it('clears the pause once the widget calms down and emits normally again', () => {
    const { runtime, advance } = setup(
      [widget('a', 'script'), widget('b', 'display')],
      [['a', 'b']],
    );
    for (let i = 0; i <= MAX_EMITS_PER_SECOND; i++) runtime.emit('a', i);
    expect(runtime.store.getState().errors.get('a')).toMatch(/Paused/);
    advance(1100);
    expect(runtime.emit('a', 'calm')).toBe(true);
    expect(runtime.store.getState().errors.has('a')).toBe(false);
  });

  it('rejects values that cannot travel along a wire', () => {
    const { runtime } = setup([widget('a', 'script'), widget('b', 'display')], [['a', 'b']]);
    expect(runtime.emit('a', Number.NaN)).toBe(false);
    expect(runtime.store.getState().errors.get('a')).toMatch(/NaN or Infinity/);
  });

  it('re-delivers when a wire is connected, and forgets deleted widgets', () => {
    const { runtime, setDoc, doc } = setup([widget('a', 'number'), widget('b', 'display')], []);
    const received = vi.fn();
    runtime.register('b', received);
    runtime.emit('a', 11);
    expect(received).not.toHaveBeenCalled();

    setDoc({
      ...doc(),
      edges: { w: { id: 'w', source: 'a', sourcePort: 'right', target: 'b', targetPort: 'left' } },
    });
    expect(received).toHaveBeenCalledWith(11, { a: 11 });

    const nodes = Object.fromEntries(Object.entries(doc().nodes).filter(([id]) => id !== 'a'));
    setDoc({ ...doc(), nodes, nodeOrder: ['b'], edges: {} });
    expect(runtime.store.getState().outputs.has('a')).toBe(false);
  });

  it('tracks busy state and errors per widget', () => {
    const { runtime } = setup([widget('s', 'script')], []);
    runtime.setBusy('s', true);
    runtime.setError('s', 'TypeError: x is undefined');
    expect(runtime.store.getState().busy.has('s')).toBe(true);
    expect(runtime.store.getState().errors.get('s')).toMatch(/TypeError/);
    runtime.setBusy('s', false);
    runtime.setError('s', null);
    expect(runtime.store.getState().busy.size).toBe(0);
    expect(runtime.store.getState().errors.size).toBe(0);
  });
});
