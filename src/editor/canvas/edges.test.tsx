import { act, fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';

beforeEach(resetStores);

function setup() {
  const { addNode, connect } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 }, label: 'A' }); // right port at (160, 32)
  const b = addNode({ center: { x: 480, y: 32 }, label: 'B' }); // left port at (400, 32)
  const edge = connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
  if (!edge) throw new Error('edge not created');
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  return { a, b, edge };
}

function visiblePath(edgeId: string): SVGPathElement {
  const path = document.querySelector<SVGPathElement>(`[data-edge-id="${edgeId}"] path`);
  if (!path) throw new Error('edge not rendered');
  return path;
}

function hitPath(edgeId: string): SVGPathElement {
  const paths = document.querySelectorAll<SVGPathElement>(`[data-edge-id="${edgeId}"] path`);
  const hit = paths[1];
  if (!hit) throw new Error('hit path missing');
  return hit;
}

describe('edges', () => {
  it('draws a cubic Bézier from the source port to the target port with an arrowhead', () => {
    const { edge } = setup();
    const path = visiblePath(edge);
    // Starts at A's right port, ends at B's left port, control points pushed outward.
    expect(path.getAttribute('d')).toBe('M 160 32 C 280 32, 280 32, 400 32');
    expect(path.getAttribute('marker-end')).toBe('url(#fs-arrow)');
  });

  it('follows a node when it moves', () => {
    const { a, edge } = setup();
    act(() => {
      documentStore.getState().moveNodes([a], { x: 0, y: 100 });
    });
    expect(visiblePath(edge).getAttribute('d')).toMatch(/^M 160 132 /);
  });

  it('is selected by clicking its wide invisible hit path', () => {
    const { a, edge } = setup();
    uiStore.getState().selectOnly([a]);
    const hit = hitPath(edge);
    expect(hit.getAttribute('stroke-width')).toBe('14');
    fireEvent.pointerDown(hit, { button: 0, pointerId: 1 });
    expect([...uiStore.getState().selectedEdgeIds]).toEqual([edge]);
    expect(uiStore.getState().selectedNodeIds.size).toBe(0);
    expect(visiblePath(edge).getAttribute('marker-end')).toBe('url(#fs-arrow-selected)');
  });

  it('Shift+click toggles an edge without dropping the rest of the selection', () => {
    const { a, edge } = setup();
    uiStore.getState().selectOnly([a]);
    fireEvent.pointerDown(hitPath(edge), { button: 0, pointerId: 1, shiftKey: true });
    expect(uiStore.getState().selectedNodeIds.has(a)).toBe(true);
    expect(uiStore.getState().selectedEdgeIds.has(edge)).toBe(true);
    fireEvent.pointerDown(hitPath(edge), { button: 0, pointerId: 1, shiftKey: true });
    expect(uiStore.getState().selectedEdgeIds.has(edge)).toBe(false);
  });

  it('disappears together with a deleted endpoint node', () => {
    const { a, edge } = setup();
    act(() => {
      documentStore.getState().deleteElements({ nodeIds: [a] });
    });
    expect(document.querySelector(`[data-edge-id="${edge}"]`)).toBeNull();
  });
});
