import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import GuidePage from './GuidePage';

function renderGuide() {
  return render(
    <MemoryRouter initialEntries={['/architecture']}>
      <GuidePage />
    </MemoryRouter>,
  );
}

describe('architecture guide', () => {
  it('has one page heading and a heading for every chapter', () => {
    renderGuide();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    for (const chapter of CHAPTERS) {
      expect(screen.getByRole('heading', { level: 2, name: chapter.title })).toBeInTheDocument();
    }
  });

  it('lists every chapter in the table of contents, each pointing at an existing section', () => {
    const { container } = renderGuide();
    const toc = screen.getByRole('navigation', { name: 'Chapters' });
    const links = within(toc).getAllByRole('link');
    expect(links).toHaveLength(CHAPTERS.length);
    for (const link of links) {
      const id = (link.getAttribute('href') ?? '').slice(1);
      expect(container.querySelector(`section#${id}`)).not.toBeNull();
    }
  });

  it('uses unique chapter ids', () => {
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  });

  it('gives every diagram a text alternative', () => {
    renderGuide();
    const diagrams = screen.getAllByRole('img');
    expect(diagrams.length).toBeGreaterThanOrEqual(CHAPTERS.length);
    for (const diagram of diagrams) {
      expect(diagram.getAttribute('aria-label')?.length ?? 0).toBeGreaterThan(20);
    }
  });

  it('contains no placeholder copy and no empty links', () => {
    const { container } = renderGuide();
    expect(container.textContent).not.toMatch(/lorem|todo|tbd|placeholder|coming soon/i);
    for (const link of container.querySelectorAll('a')) {
      const href = link.getAttribute('href') ?? '';
      expect(href === '' || href === '#').toBe(false);
    }
  });

  it('ends with a way into the editor', () => {
    renderGuide();
    const ctas = screen.getAllByRole('link', { name: /open editor/i });
    expect(ctas.some((cta) => cta.getAttribute('href') === '/editor')).toBe(true);
  });
});
