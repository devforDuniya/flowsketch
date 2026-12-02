import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { screenToWorld } from '../../geometry/transform';
import { documentStore } from '../../store/documentStore';
import { viewportStore } from '../../store/viewportStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';
import { MINIMAP_SIZE } from './minimapDraw';

beforeEach(resetStores);

function renderEditor() {
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  // jsdom has no layout; report the canvas size a ResizeObserver would.
  viewportStore.getState().setCanvasSize({ width: 800, height: 600 });
}

const viewCenter = () => screenToWorld({ x: 400, y: 300 }, viewportStore.getState().viewport);

describe('minimap', () => {
  it('is an image with an accessible description', () => {
    renderEditor();
    expect(screen.getByRole('img', { name: /Minimap of the whole diagram/ })).toBeInTheDocument();
  });

  it('clicking a point on the minimap centres the view on that world point', () => {
    documentStore.getState().addNode({ center: { x: 3000, y: 2000 } });
    renderEditor();
    // The minimap's right-bottom area holds the far-away node; click its centre region.
    const minimap = screen.getByTestId('minimap');
    fireEvent.pointerDown(minimap, {
      button: 0,
      pointerId: 1,
      clientX: MINIMAP_SIZE.width - 20,
      clientY: MINIMAP_SIZE.height - 20,
    });
    fireEvent.pointerUp(minimap, { pointerId: 1 });
    const center = viewCenter();
    // Moved most of the way toward the node from the origin.
    expect(center.x).toBeGreaterThan(2000);
    expect(center.y).toBeGreaterThan(1200);
    expect(viewportStore.getState().viewport.zoom).toBe(1);
  });

  it('dragging on the minimap keeps moving the view with the pointer', () => {
    documentStore.getState().addNode({ center: { x: 1000, y: 1000 } });
    renderEditor();
    const minimap = screen.getByTestId('minimap');
    fireEvent.pointerDown(minimap, { button: 0, pointerId: 1, clientX: 50, clientY: 50 });
    const first = viewCenter();
    fireEvent.pointerMove(minimap, { pointerId: 1, clientX: 90, clientY: 50 });
    const second = viewCenter();
    fireEvent.pointerUp(minimap, { pointerId: 1 });
    expect(second.x).toBeGreaterThan(first.x);
    expect(second.y).toBeCloseTo(first.y);
  });

  it('copes with no 2D context (jsdom) without throwing', () => {
    expect(() => {
      renderEditor();
    }).not.toThrow();
  });
});
