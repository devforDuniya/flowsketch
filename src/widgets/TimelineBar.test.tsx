import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { handleShortcut } from '../editor/interactions/useEditorShortcuts';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { documentStore } from '../store/documentStore';
import { resetStores } from '../test/resetStores';
import { flowTimeline, widgetRuntime } from './instance';
import { TimelineBar } from './TimelineBar';
import type { WidgetType } from './types';

function widget(id: string, type: WidgetType, label: string): DiagramNode {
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

function seed() {
  const nodes = [widget('calc', 'calculator', 'Calculator'), widget('total', 'display', 'Total')];
  const doc: DiagramDoc = {
    version: 2,
    nodes: Object.fromEntries(nodes.map((n) => [n.id, n])),
    nodeOrder: nodes.map((n) => n.id),
    edges: {
      w0: { id: 'w0', source: 'calc', sourcePort: 'right', target: 'total', targetPort: 'left' },
    },
  };
  documentStore.getState().loadDocument(doc);
}

const status = () => screen.getByTestId('timeline-status').textContent;

describe('flow timeline bar', () => {
  beforeEach(() => {
    resetStores();
    seed();
  });

  it('is hidden until opened, and the H shortcut toggles it', () => {
    render(<TimelineBar />);
    expect(screen.queryByRole('region', { name: 'Flow timeline' })).toBeNull();
    act(() => {
      handleShortcut(new KeyboardEvent('keydown', { key: 'h' }));
    });
    expect(screen.getByRole('region', { name: 'Flow timeline' })).toBeInTheDocument();
    act(() => {
      handleShortcut(new KeyboardEvent('keydown', { key: 'h' }));
    });
    expect(screen.queryByRole('region', { name: 'Flow timeline' })).toBeNull();
  });

  it('explains itself and disables its controls before any value is sent', () => {
    act(() => {
      flowTimeline.setOpen(true);
    });
    render(<TimelineBar />);
    expect(status()).toMatch(/No values yet/);
    for (const name of ['Previous value', 'Replay values', 'Next value', 'Clear timeline']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
    expect(screen.getByLabelText('Flow timeline position')).toBeDisabled();
  });

  it('steps back through values, describes each one, and returns to live', () => {
    act(() => {
      flowTimeline.setOpen(true);
      widgetRuntime.emit('calc', 6);
      widgetRuntime.emit('calc', 42);
    });
    render(<TimelineBar />);
    expect(status()).toBe('Live · 2 values recorded');
    expect(screen.getByRole('button', { name: 'Next value' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Previous value' }));
    expect(status()).toMatch(/^2 of 2 · Calculator sent 42 along 1 wire · \d+\.\d s$/);
    fireEvent.click(screen.getByRole('button', { name: 'Previous value' }));
    expect(status()).toMatch(/^1 of 2 · Calculator sent 6 along 1 wire · 0\.0 s$/);
    expect(screen.getByRole('button', { name: 'Previous value' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Back to live' }));
    expect(status()).toBe('Live · 2 values recorded');
  });

  it('the scrubber seeks straight to a value and reports it to screen readers', () => {
    act(() => {
      flowTimeline.setOpen(true);
      widgetRuntime.emit('calc', 1);
      widgetRuntime.emit('calc', 2);
      widgetRuntime.emit('calc', 3);
    });
    render(<TimelineBar />);
    const slider = screen.getByLabelText('Flow timeline position');
    expect(slider).toHaveAttribute('max', '2');
    fireEvent.change(slider, { target: { value: '1' } });
    expect(status()).toMatch(/^2 of 3 · Calculator sent 2/);
    expect(slider).toHaveAttribute('aria-valuetext', status());
  });

  it('clear empties the timeline', () => {
    act(() => {
      flowTimeline.setOpen(true);
      widgetRuntime.emit('calc', 5);
    });
    render(<TimelineBar />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear timeline' }));
    expect(status()).toMatch(/No values yet/);
    expect(widgetRuntime.store.getState().events).toEqual([]);
  });

  it('closing returns the canvas to live', () => {
    act(() => {
      flowTimeline.setOpen(true);
      widgetRuntime.emit('calc', 5);
      flowTimeline.seek(0);
    });
    render(<TimelineBar />);
    fireEvent.click(screen.getByRole('button', { name: 'Close flow timeline' }));
    expect(flowTimeline.store.getState()).toMatchObject({ open: false, cursor: null });
  });
});
