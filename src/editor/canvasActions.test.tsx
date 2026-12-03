import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { viewportStore } from '../store/viewportStore';
import { resetStores } from '../test/resetStores';
import { addNodeAtCenter, clearCanvas } from './commands';
import EditorPage from './EditorPage';
import { playbackStore } from './studio/playbackStore';

beforeEach(resetStores);

const nodes = () => documentStore.getState().doc.nodeOrder;

function renderEditor() {
  return render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
}

describe('add node button', () => {
  it('adds a selected node in the middle of the view, cascading repeated adds', () => {
    viewportStore.setState({ viewport: { x: 100, y: 50, zoom: 2 } });
    const first = addNodeAtCenter();
    const second = addNodeAtCenter();
    const a = documentStore.getState().doc.nodes[first];
    const b = documentStore.getState().doc.nodes[second];
    if (!a || !b) throw new Error('nodes were not added');
    // Canvas is 800×600, so the middle is screen (400, 300) = world (150, 125).
    expect(a.x + a.width / 2).toBe(150);
    expect(a.y + a.height / 2).toBe(125);
    expect(b.x - a.x).toBeGreaterThan(0);
    expect([...uiStore.getState().selectedNodeIds]).toEqual([second]);
  });

  it('lands on the grid when snapping is on', () => {
    viewportStore.setState({ viewport: { x: 7, y: 3, zoom: 1 } });
    uiStore.setState({ snapToGrid: true });
    const node = documentStore.getState().doc.nodes[addNodeAtCenter()];
    expect(((node?.x ?? 0) + (node?.width ?? 0) / 2) % 16).toBe(0);
  });

  it('is in the studio rail', async () => {
    const user = userEvent.setup();
    renderEditor();
    const rail = screen.getByRole('group', { name: 'Studio tools' });
    await user.click(within(rail).getByRole('button', { name: 'Add node' }));
    expect(nodes()).toHaveLength(1);
  });
});

describe('clear canvas', () => {
  it('removes everything as one undo step, stops playback and clears the selection', () => {
    const a = documentStore.getState().addNode({ center: { x: 0, y: 0 } });
    const b = documentStore.getState().addNode({ center: { x: 300, y: 0 } });
    documentStore
      .getState()
      .connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    uiStore.getState().selectOnly([a]);
    playbackStore.getState().play();
    const before = documentStore.getState().doc;

    expect(clearCanvas()).toBe(true);
    expect(nodes()).toEqual([]);
    expect(documentStore.getState().doc.edges).toEqual({});
    expect(uiStore.getState().selectedNodeIds.size).toBe(0);
    expect(playbackStore.getState().schedule).toBeNull();

    documentStore.getState().undo();
    expect(documentStore.getState().doc).toEqual(before);
  });

  it('does nothing on an empty canvas or in the middle of a drag', () => {
    expect(clearCanvas()).toBe(false);
    expect(documentStore.getState().past).toHaveLength(0);
    documentStore.getState().addNode({ center: { x: 0, y: 0 } });
    documentStore.getState().beginTransaction();
    expect(clearCanvas()).toBe(false);
    documentStore.getState().cancelTransaction();
    expect(nodes()).toHaveLength(1);
  });

  it('asks first, says what will be removed, and can be cancelled', async () => {
    const user = userEvent.setup();
    documentStore.getState().addNode({ center: { x: 0, y: 0 } });
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Clear canvas' }));
    const dialog = screen.getByRole('dialog', { name: 'Clear the canvas?' });
    expect(dialog).toHaveTextContent('1 node and 0 connections');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(nodes()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Clear canvas' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Clear the canvas?' })).getByRole('button', {
        name: 'Clear canvas',
      }),
    );
    expect(nodes()).toHaveLength(0);
    expect(screen.getByText(/Canvas cleared/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear canvas' })).toBeDisabled();
  });

  it('keyboard shortcuts are paused while the confirmation is open', async () => {
    const user = userEvent.setup();
    documentStore.getState().addNode({ center: { x: 0, y: 0 } });
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Clear canvas' }));
    await user.keyboard('g');
    expect(uiStore.getState().snapToGrid).toBe(false);
  });
});

describe('undo and redo buttons', () => {
  it('are disabled until there is something to undo or redo, and work', async () => {
    const user = userEvent.setup();
    renderEditor();
    const undoButton = screen.getByRole('button', { name: 'Undo' });
    const redoButton = screen.getByRole('button', { name: 'Redo' });
    expect(undoButton).toBeDisabled();
    expect(redoButton).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Add node' }));
    expect(undoButton).toBeEnabled();
    await user.click(undoButton);
    expect(nodes()).toHaveLength(0);
    // The undone node was selected; the selection must not point at it any more.
    expect(uiStore.getState().selectedNodeIds.size).toBe(0);
    expect(redoButton).toBeEnabled();
    await user.click(redoButton);
    expect(nodes()).toHaveLength(1);
  });
});
