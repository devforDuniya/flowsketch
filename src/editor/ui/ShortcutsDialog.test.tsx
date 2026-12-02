import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { uiStore } from '../../store/uiStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';
import { shortcutGroups } from '../shortcutList';

beforeEach(resetStores);

function renderEditor() {
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
}

/** Closed dialogs have no computable accessible name (their heading is hidden), so match the heading text. */
function dialog(): HTMLDialogElement {
  const match = screen
    .getAllByRole<HTMLDialogElement>('dialog', { hidden: true })
    .find((element) => element.querySelector('h2')?.textContent === 'Keyboard shortcuts');
  if (!match) throw new Error('shortcuts dialog not rendered');
  return match;
}

describe('keyboard shortcuts dialog', () => {
  it('opens with ? and lists the shortcuts', () => {
    renderEditor();
    expect(dialog().open).toBe(false);
    act(() => {
      fireEvent.keyDown(window, { key: '?', shiftKey: true });
    });
    expect(dialog().open).toBe(true);
    expect(screen.getByRole('heading', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Duplicate' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('opens from the toolbar button', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    expect(dialog().open).toBe(true);
  });

  it('closes with the Close button and updates the store', async () => {
    const user = userEvent.setup();
    renderEditor();
    act(() => {
      uiStore.getState().setShortcutsOpen(true);
    });
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(dialog().open).toBe(false);
    expect(uiStore.getState().shortcutsOpen).toBe(false);
  });

  it('closes when the browser closes it (Escape fires the close event)', () => {
    renderEditor();
    act(() => {
      uiStore.getState().setShortcutsOpen(true);
    });
    act(() => {
      dialog().close();
    });
    expect(uiStore.getState().shortcutsOpen).toBe(false);
  });
});

describe('shortcut list', () => {
  it('uses the platform modifier label', () => {
    const labels = shortcutGroups('⌘').flatMap((g) => g.entries.flatMap((e) => e.keys.flat()));
    expect(labels).toContain('⌘');
    expect(shortcutGroups('Ctrl').flatMap((g) => g.entries.map((e) => e.action))).toContain('Undo');
  });
});
