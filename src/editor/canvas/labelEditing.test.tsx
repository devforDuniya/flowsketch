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

function setup() {
  const id = documentStore.getState().addNode({ center: { x: 180, y: 132 }, label: 'Start' });
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  const element = document.querySelector(`[data-node-id="${id}"]`);
  if (!element) throw new Error('node not rendered');
  return { id, element, historyBefore: documentStore.getState().past.length };
}

const label = (id: string) => documentStore.getState().doc.nodes[id]?.label;

describe('inline label editing', () => {
  it('double-clicking a node opens an input over it, focused, with the label selected', () => {
    const { element } = setup();
    fireEvent.doubleClick(element);
    const input = screen.getByRole('textbox', { name: 'Node label' });
    expect(input).toHaveValue('Start');
    expect(input).toHaveFocus();
    expect((input as HTMLInputElement).selectionStart).toBe(0);
    expect((input as HTMLInputElement).selectionEnd).toBe(5);
    // Positioned over the node: top-left (100, 100), 160×64 at 100% zoom.
    expect(input).toHaveStyle({ left: '100px', top: '100px', width: '160px', height: '64px' });
  });

  it('does not create a new node underneath', () => {
    const { element } = setup();
    fireEvent.doubleClick(element);
    expect(documentStore.getState().doc.nodeOrder).toHaveLength(1);
  });

  it('Enter saves the new label as one undo step', async () => {
    const user = userEvent.setup();
    const { id, element, historyBefore } = setup();
    fireEvent.doubleClick(element);
    await user.keyboard('Login{Enter}');
    expect(label(id)).toBe('Login');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(documentStore.getState().past).toHaveLength(historyBefore + 1);
  });

  it('Escape cancels and keeps the old label', async () => {
    const user = userEvent.setup();
    const { id, element, historyBefore } = setup();
    fireEvent.doubleClick(element);
    await user.keyboard('Discarded{Escape}');
    expect(label(id)).toBe('Start');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(documentStore.getState().past).toHaveLength(historyBefore);
  });

  it('clicking away (blur) saves', async () => {
    const user = userEvent.setup();
    const { id, element } = setup();
    fireEvent.doubleClick(element);
    await user.keyboard('Checkout');
    fireEvent.blur(screen.getByRole('textbox'));
    expect(label(id)).toBe('Checkout');
  });

  it('typing shortcut keys into the label never triggers shortcuts', async () => {
    const user = userEvent.setup();
    const { id, element } = setup();
    uiStore.getState().selectOnly([id]);
    fireEvent.doubleClick(element);
    await user.keyboard('{Backspace}g?{Delete}{ArrowLeft}{Control>}a{/Control}x{Enter}');
    expect(documentStore.getState().doc.nodeOrder).toEqual([id]);
    expect(uiStore.getState().snapToGrid).toBe(false);
    expect(uiStore.getState().shortcutsOpen).toBe(false);
    expect(documentStore.getState().doc.nodes[id]).toMatchObject({ x: 100, y: 100 });
    expect(label(id)).toBe('x');
  });

  it('scales and positions the input with the zoom', () => {
    viewportStore.setState({ viewport: { x: 10, y: 20, zoom: 2 } });
    const { element } = setup();
    fireEvent.doubleClick(element);
    expect(screen.getByRole('textbox')).toHaveStyle({
      left: '210px',
      top: '220px',
      width: '320px',
      fontSize: '28px',
    });
  });
});
