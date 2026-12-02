import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { themeStore } from '../../app/themeStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';

beforeEach(() => {
  resetStores();
  themeStore.getState().setPreference('light');
});

describe('theme toggle', () => {
  it('switches between light and dark and updates the <html> class', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <EditorPage />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveClass('dark');
    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement).not.toHaveClass('dark');
  });
});
