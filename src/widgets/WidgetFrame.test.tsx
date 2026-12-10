import { act, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { documentStore } from '../store/documentStore';
import { resetStores } from '../test/resetStores';
import { widgetRuntime } from './instance';
import { PROTOCOL, PROTOCOL_VERSION } from './protocol';
import { WidgetFrame } from './WidgetFrame';

beforeEach(resetStores);

function frameFor(spec: Parameters<typeof WidgetFrame>[0]['spec'], nodeId = 'n') {
  const { container } = render(<WidgetFrame nodeId={nodeId} spec={spec} title="Widget" />);
  const frame = container.querySelector('iframe');
  if (!frame) throw new Error('no iframe');
  return frame;
}

describe('WidgetFrame', () => {
  it('never lazy-loads app widgets, so ones that start off-screen still emit their values', () => {
    for (const type of ['calculator', 'number', 'text', 'display', 'chart', 'html'] as const) {
      expect(frameFor({ type }).hasAttribute('loading')).toBe(false);
    }
  });

  it('lazy-loads third-party pages', () => {
    expect(frameFor({ type: 'url', url: 'https://example.com/' }).getAttribute('loading')).toBe(
      'lazy',
    );
  });

  it('sandboxes built-in apps to scripts only, and custom apps without same-origin access', () => {
    expect(frameFor({ type: 'calculator' }).getAttribute('sandbox')).toBe('allow-scripts');
    expect(frameFor({ type: 'html', html: '<p>x</p>' }).getAttribute('sandbox')).not.toContain(
      'allow-same-origin',
    );
  });

  it('renders an explanation instead of an iframe for a URL it refuses', () => {
    const { container } = render(
      <WidgetFrame
        nodeId="n"
        spec={{ type: 'url', url: 'http://insecure.example' }}
        title="Widget"
      />,
    );
    expect(container.querySelector('iframe')).toBeNull();
    expect(container).toHaveTextContent('Only https:// pages can be embedded.');
  });
});

function wiredDoc(): DiagramDoc {
  const node = (id: string, type: 'calculator' | 'display'): DiagramNode => ({
    id,
    x: 0,
    y: 0,
    width: 200,
    height: 120,
    label: id,
    shape: 'rounded',
    fill: 'white',
    widget: { type },
  });
  return {
    version: 2,
    nodes: { calc: node('calc', 'calculator'), show: node('show', 'display') },
    nodeOrder: ['calc', 'show'],
    edges: {
      w: { id: 'w', source: 'calc', sourcePort: 'right', target: 'show', targetPort: 'left' },
    },
  };
}

/** Mounts a frame and lets the test speak for the app inside it. */
function bridge(nodeId: string) {
  const frame = frameFor({ type: 'display' }, nodeId);
  const win = frame.contentWindow;
  if (!win) throw new Error('no window');
  const posted: Record<string, unknown>[] = [];
  vi.spyOn(win, 'postMessage').mockImplementation((message: unknown) => {
    posted.push(message as Record<string, unknown>);
  });
  const say = (message: Record<string, unknown>) => {
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { protocol: PROTOCOL, version: PROTOCOL_VERSION, ...message },
          source: win,
        }),
      );
    });
  };
  return { posted, say, inputs: () => posted.filter((m) => m.type === 'input') };
}

describe('WidgetFrame handshake', () => {
  beforeEach(() => {
    documentStore.getState().loadDocument(wiredDoc());
  });

  it('says hello on attach, so an app that loaded before the editor listened answers', async () => {
    const frame = frameFor({ type: 'display' }, 'show');
    const win = frame.contentWindow;
    if (!win) throw new Error('no window');
    // postMessage delivers asynchronously, so listening after the mount still hears it.
    const heard: unknown[] = [];
    win.addEventListener('message', (event) => heard.push(event.data));
    await waitFor(() => {
      expect(heard).toContainEqual(expect.objectContaining({ type: 'hello' }));
    });
  });

  it('sends the latest input on every ready, so a reloaded app is never left waiting', () => {
    const app = bridge('show');
    act(() => {
      widgetRuntime.emit('calc', 42);
    });
    expect(app.inputs()).toHaveLength(0);
    app.say({ type: 'ready' });
    expect(app.inputs().at(-1)).toMatchObject({ value: 42, again: true });
    // The frame reloads and says ready again: it gets 42 again.
    app.say({ type: 'ready' });
    expect(app.inputs()).toHaveLength(2);
  });

  it('takes a re-sent output only when the editor missed the first one', () => {
    const app = bridge('calc');
    app.say({ type: 'output', value: 7, again: true });
    expect(widgetRuntime.store.getState().outputs.get('calc')).toBe(7);
    app.say({ type: 'output', value: 8, again: true });
    expect(widgetRuntime.store.getState().outputs.get('calc')).toBe(7);
    app.say({ type: 'output', value: 9 });
    expect(widgetRuntime.store.getState().outputs.get('calc')).toBe(9);
  });
});
