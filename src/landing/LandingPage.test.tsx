import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GITHUB_PROFILE_URL, LINKEDIN_URL, PORTFOLIO_URL, REPO_URL } from '../app/links';
import LandingPage from './LandingPage';
import { LAUNCH_VIDEO_POSTER, LAUNCH_VIDEO_SRC } from './LaunchVideo';

function renderLanding() {
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe('landing page', () => {
  it('has one h1 and a heading for every section', () => {
    renderLanding();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    for (const name of [
      /See it in twenty seconds/,
      /Built from first principles/,
      /From sketch to a flow/,
      /Fast from the keyboard/,
      /one double-click away/,
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
  });

  it('links every "Open editor" call to action to the editor', () => {
    renderLanding();
    const links = screen.getAllByRole('link', { name: 'Open editor' });
    expect(links.length).toBeGreaterThanOrEqual(3);
    for (const link of links) expect(link).toHaveAttribute('href', '/editor');
  });

  it('links to the GitHub repo, profile, portfolio and LinkedIn: no dead links', () => {
    renderLanding();
    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href') ?? '');
    for (const url of [REPO_URL, GITHUB_PROFILE_URL, PORTFOLIO_URL, LINKEDIN_URL]) {
      expect(hrefs).toContain(url);
    }
    for (const href of hrefs) {
      expect(href).toMatch(/^(\/|#(main|features|how-it-works|shortcuts)$|https:\/\/)/);
      expect(href).not.toBe('#');
    }
  });

  it('shows the launch video with controls, a poster and no autoplay or preload', () => {
    renderLanding();
    const video = screen.getByLabelText<HTMLVideoElement>(/FlowSketch launch video/);
    expect(video.tagName).toBe('VIDEO');
    expect(video).toHaveAttribute('src', LAUNCH_VIDEO_SRC);
    expect(video).toHaveAttribute('poster', LAUNCH_VIDEO_POSTER);
    expect(video).toHaveAttribute('controls');
    expect(video).toHaveAttribute('preload', 'none');
    expect(video).not.toHaveAttribute('autoplay');
  });

  it('offers a skip link to the main content', () => {
    renderLanding();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    expect(document.getElementById('main')).not.toBeNull();
  });

  it('describes the self-drawing hero diagram for screen readers', () => {
    renderLanding();
    expect(screen.getByRole('img', { name: /flow diagram drawing itself/ })).toBeInTheDocument();
  });

  it('shows shortcuts from the same data as the editor dialog', () => {
    renderLanding();
    const section = screen.getByRole('region', { name: /Fast from the keyboard/ });
    expect(within(section).getByText('Duplicate')).toBeInTheDocument();
    expect(within(section).getByText('Play / stop flow')).toBeInTheDocument();
  });

  it('contains no placeholder copy', () => {
    renderLanding();
    expect(document.body.textContent).not.toMatch(/lorem|ipsum|todo|placeholder/i);
  });
});
