import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';

beforeEach(resetStores);

function renderEditor() {
  return render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
}

const zoomLevel = () => screen.getByLabelText('Zoom level').textContent;

describe('toolbar', () => {
  it('links back to the home page and to the architecture guide', () => {
    renderEditor();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'How FlowSketch works' })).toHaveAttribute(
      'href',
      '/architecture',
    );
  });

  it('shows the zoom as a percentage and updates it with zoom in and zoom out', async () => {
    const user = userEvent.setup();
    renderEditor();
    expect(zoomLevel()).toBe('100%');
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(zoomLevel()).toBe('120%');
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(zoomLevel()).toBe('83%');
  });

  it('resets to 100%', async () => {
    const user = userEvent.setup();
    viewportStore.setState({ viewport: { x: 0, y: 0, zoom: 2.7 } });
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Reset zoom to 100%' }));
    expect(zoomLevel()).toBe('100%');
  });

  it('disables zoom out at 25% and zoom in at 400%', () => {
    viewportStore.setState({ viewport: { x: 0, y: 0, zoom: 0.25 } });
    const { unmount } = renderEditor();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
    unmount();
    viewportStore.setState({ viewport: { x: 0, y: 0, zoom: 4 } });
    renderEditor();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
  });

  it('disables fit-to-content on an empty diagram and frames the content otherwise', async () => {
    const user = userEvent.setup();
    renderEditor();
    // jsdom has no layout, so the canvas measures 0×0 on mount; report a real size
    // the way ResizeObserver would in a browser.
    viewportStore.getState().setCanvasSize({ width: 800, height: 600 });
    expect(screen.getByRole('button', { name: 'Fit to content' })).toBeDisabled();

    documentStore.getState().addNode({ center: { x: 2000, y: 1500 } });
    const fit = screen.getByRole('button', { name: 'Fit to content' });
    await user.click(fit);
    // The 800×600 canvas centre now shows the node's centre.
    const { viewport } = viewportStore.getState();
    expect((400 - viewport.x) / viewport.zoom).toBeCloseTo(2000);
    expect((300 - viewport.y) / viewport.zoom).toBeCloseTo(1500);
  });

  it('toggles snapping from the toolbar and reports it with aria-pressed', async () => {
    const user = userEvent.setup();
    renderEditor();
    const snap = screen.getByRole('button', { name: 'Snap to grid' });
    expect(snap).toHaveAttribute('aria-pressed', 'false');
    await user.click(snap);
    expect(snap).toHaveAttribute('aria-pressed', 'true');
    expect(uiStore.getState().snapToGrid).toBe(true);
  });

  it('every toolbar button has an accessible name', () => {
    renderEditor();
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAccessibleName();
    }
  });
});

describe('G shortcut', () => {
  it('toggles snapping', () => {
    renderEditor();
    fireEvent.keyDown(window, { key: 'g' });
    expect(uiStore.getState().snapToGrid).toBe(true);
    fireEvent.keyDown(window, { key: 'G' });
    expect(uiStore.getState().snapToGrid).toBe(false);
  });

  it('does not fire with Ctrl, Cmd or Alt held', () => {
    renderEditor();
    fireEvent.keyDown(window, { key: 'g', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'g', metaKey: true });
    fireEvent.keyDown(window, { key: 'g', altKey: true });
    expect(uiStore.getState().snapToGrid).toBe(false);
  });

  it('does not fire while typing in a text field', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <input aria-label="Label" />
        <EditorPage />
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText('Label'), 'grid');
    expect(uiStore.getState().snapToGrid).toBe(false);
  });
});
