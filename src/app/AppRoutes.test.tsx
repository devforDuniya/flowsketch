import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from './AppRoutes';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('AppRoutes', () => {
  it('shows the landing page with "Open editor" links at /', async () => {
    renderAt('/');
    expect(
      await screen.findByRole('heading', { level: 1, name: /Sketch flows/ }),
    ).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'Open editor' })) {
      expect(link).toHaveAttribute('href', '/editor');
    }
  });

  it('shows the editor at /editor', async () => {
    renderAt('/editor');
    expect(await screen.findByRole('group', { name: 'Diagram canvas' })).toBeInTheDocument();
  });

  it('shows a not-found page for unknown paths', async () => {
    renderAt('/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
