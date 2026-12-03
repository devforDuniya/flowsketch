import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../store/documentStore';
import { resetStores } from '../test/resetStores';
import { widgetRuntime } from './instance';
import { ScriptBody } from './ScriptBody';

beforeEach(resetStores);

describe('ScriptBody', () => {
  it('waits for its first value when something is wired into it', () => {
    const { addNode, connect } = documentStore.getState();
    const source = addNode({ center: { x: 0, y: 0 }, widget: { type: 'calculator' } });
    const script = addNode({
      center: { x: 400, y: 0 },
      widget: { type: 'script', code: 'return input * 1.18;' },
    });
    connect({ source, sourcePort: 'right', target: script, targetPort: 'left' });
    render(<ScriptBody nodeId={script} code="return input * 1.18;" />);
    // No run happened: no busy state and no error (jsdom has no Workers, so a run would error).
    expect(widgetRuntime.store.getState().busy.has(script)).toBe(false);
    expect(widgetRuntime.store.getState().errors.has(script)).toBe(false);
    expect(screen.getByTestId('script-result')).toHaveTextContent('—');
  });

  it('runs once by itself when nothing is wired in', () => {
    const script = documentStore
      .getState()
      .addNode({ center: { x: 0, y: 0 }, widget: { type: 'script', code: 'return [1, 2, 3];' } });
    render(<ScriptBody nodeId={script} code="return [1, 2, 3];" />);
    // It attempted a run (here it reports jsdom's missing Worker support).
    expect(
      widgetRuntime.store.getState().busy.has(script) ||
        widgetRuntime.store.getState().errors.has(script),
    ).toBe(true);
  });
});
