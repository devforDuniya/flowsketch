import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';
import { playbackStore } from './playbackStore';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  resetStores();
});

afterEach(() => {
  vi.useRealTimers();
});

function setup() {
  const { addNode, connect } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 }, label: 'A' });
  const b = addNode({ center: { x: 480, y: 32 }, label: 'B' });
  const c = addNode({ center: { x: 880, y: 32 }, label: 'C' });
  connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
  connect({ source: b, sourcePort: 'right', target: c, targetPort: 'left' });
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  return { a, b, c };
}

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe('flow playback', () => {
  it('Play sends a particle along the first edge, then lights up the next node', () => {
    const { b } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Play flow' }));
    expect(screen.getByRole('button', { name: 'Stop flow' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    advance(500);
    expect(screen.getAllByTestId('flow-particle')).toHaveLength(1);
    expect(document.querySelector(`[data-flow-node="${b}"]`)).toBeNull();
    advance(1200);
    expect(document.querySelector(`[data-flow-node="${b}"]`)).not.toBeNull();
  });

  it('stops by itself after the last node, removing the overlay', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Play flow' }));
    advance(10_000);
    expect(screen.queryByTestId('flow-overlay')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play flow' })).toBeInTheDocument();
  });

  it('P toggles playback and the first Escape stops it without clearing the selection', () => {
    const { a } = setup();
    act(() => {
      uiStore.getState().selectOnly([a]);
    });
    act(() => {
      fireEvent.keyDown(window, { key: 'p' });
    });
    expect(playbackStore.getState().schedule).not.toBeNull();
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(playbackStore.getState().schedule).toBeNull();
    expect(uiStore.getState().selectedNodeIds.has(a)).toBe(true);
  });

  it('plays from the selected node when there is a selection', () => {
    const { a, b } = setup();
    act(() => {
      uiStore.getState().selectOnly([b]);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Play flow' }));
    expect(playbackStore.getState().schedule?.starts).toEqual([b]);
    expect(playbackStore.getState().schedule?.reachedAt.has(a)).toBe(false);
  });

  it('with everything selected, starts at the real entry point instead of every node', () => {
    const { a, b, c } = setup();
    act(() => {
      uiStore.getState().selectOnly([a, b, c]);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Play flow' }));
    expect(playbackStore.getState().schedule?.starts).toEqual([a]);
  });

  it('is disabled when there are no edges to flow along', () => {
    documentStore.getState().addNode({ center: { x: 0, y: 0 } });
    render(
      <MemoryRouter>
        <EditorPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: 'Play flow' })).toBeDisabled();
  });
});

describe('tidy up from the rail and keyboard', () => {
  it('L lays the diagram out left to right', () => {
    const { a, c } = setup();
    act(() => {
      documentStore.getState().moveNodes([c], { x: -2000, y: 500 });
    });
    act(() => {
      fireEvent.keyDown(window, { key: 'l' });
    });
    advance(2000);
    const x = (id: string) => documentStore.getState().doc.nodes[id]?.x ?? NaN;
    expect(x(a)).toBeLessThan(x(c));
  });
});
