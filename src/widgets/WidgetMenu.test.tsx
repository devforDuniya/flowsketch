import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import EditorPage from '../editor/EditorPage';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { resetStores } from '../test/resetStores';

beforeEach(resetStores);

function renderEditor() {
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
}

const items = () => screen.getAllByRole('menuitem');

describe('widget menu', () => {
  it('opens with W, focuses the first item, and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.keyboard('w');
    const menu = screen.getByRole('menu', { name: 'Widgets' });
    expect(menu.parentElement).toBe(document.body); // portal: outside the rail's glass
    expect(items()[0]).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(items()[1]).toHaveFocus();
    await user.keyboard('{End}');
    expect(items().at(-1)).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(items()[0]).toHaveFocus();
  });

  it('Escape closes it and returns focus to the button, without clearing the selection', async () => {
    const user = userEvent.setup();
    const id = documentStore.getState().addNode({ center: { x: 0, y: 0 } });
    uiStore.getState().selectOnly([id]);
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Add widget' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add widget' })).toHaveFocus();
    expect(uiStore.getState().selectedNodeIds.has(id)).toBe(true);
  });

  it('arrow keys inside the menu do not nudge selected nodes', async () => {
    const user = userEvent.setup();
    const id = documentStore.getState().addNode({ center: { x: 80, y: 32 } });
    uiStore.getState().selectOnly([id]);
    renderEditor();
    await user.keyboard('w');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(documentStore.getState().doc.nodes[id]).toMatchObject({ x: 0, y: 0 });
  });

  it('stays open when clicking inside it (it lives in a portal) and closes on an outside click', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Add widget' }));
    fireEvent.pointerDown(screen.getByText('Live widgets'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    act(() => {
      fireEvent.pointerDown(document.body);
    });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('adds the chosen widget and closes', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.keyboard('w');
    await user.click(screen.getByRole('menuitem', { name: /Web page/ }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(Object.values(documentStore.getState().doc.nodes).map((n) => n.widget?.type)).toEqual([
      'url',
    ]);
  });
});
