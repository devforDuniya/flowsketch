import { describe, expect, it } from 'vitest';
import { screenToWorld } from '../geometry/transform';
import { MAX_ZOOM, MIN_ZOOM } from '../geometry/zoom';
import { createViewportStore } from './viewportStore';

function storeWithCanvas() {
  const store = createViewportStore();
  store.getState().setCanvasSize({ width: 800, height: 600 });
  return store;
}

describe('viewport store', () => {
  it('pans by a screen delta', () => {
    const store = storeWithCanvas();
    store.getState().panBy({ x: 30, y: -10 });
    expect(store.getState().viewport).toEqual({ x: 30, y: -10, zoom: 1 });
  });

  it('zooms at a point keeping that world point under it', () => {
    const store = storeWithCanvas();
    store.getState().panBy({ x: 55, y: 21 });
    const anchor = { x: 200, y: 150 };
    const before = screenToWorld(anchor, store.getState().viewport);
    store.getState().zoomAt(anchor, 2.5);
    const after = screenToWorld(anchor, store.getState().viewport);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('zoom buttons zoom around the canvas centre', () => {
    const store = storeWithCanvas();
    const center = { x: 400, y: 300 };
    const before = screenToWorld(center, store.getState().viewport);
    store.getState().zoomBy(1.2);
    expect(store.getState().viewport.zoom).toBeCloseTo(1.2);
    expect(screenToWorld(center, store.getState().viewport).x).toBeCloseTo(before.x);
  });

  it('stops at 25% and 400%', () => {
    const store = storeWithCanvas();
    for (let i = 0; i < 30; i++) store.getState().zoomBy(1.2);
    expect(store.getState().viewport.zoom).toBe(MAX_ZOOM);
    for (let i = 0; i < 60; i++) store.getState().zoomBy(1 / 1.2);
    expect(store.getState().viewport.zoom).toBe(MIN_ZOOM);
  });

  it('reset returns to 100% without jumping away from the current centre', () => {
    const store = storeWithCanvas();
    store.getState().zoomAt({ x: 10, y: 10 }, 3);
    const center = { x: 400, y: 300 };
    const before = screenToWorld(center, store.getState().viewport);
    store.getState().resetZoom();
    expect(store.getState().viewport.zoom).toBe(1);
    expect(screenToWorld(center, store.getState().viewport).x).toBeCloseTo(before.x);
  });

  it('fit to content frames the content, and returns to the default view when empty', () => {
    const store = storeWithCanvas();
    store.getState().fitToContent({ x: 1000, y: 1000, width: 200, height: 100 });
    const { viewport } = store.getState();
    expect(screenToWorld({ x: 400, y: 300 }, viewport)).toEqual({ x: 1100, y: 1050 });
    store.getState().fitToContent(null);
    expect(store.getState().viewport).toEqual({ x: 0, y: 0, zoom: 1 });
  });
});
