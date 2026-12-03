import { expect, test } from './fixtures.ts';

test.describe('landing page', () => {
  test('the hero draws its diagram, then "Open editor" leads to the editor', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Sketch flows');
    const hero = page.getByRole('img', { name: /flow diagram drawing itself/ });
    await expect(hero).toBeVisible();
    await expect(hero.locator('text')).toHaveCount(7);

    await page.getByRole('main').getByRole('link', { name: 'Open editor' }).first().click();
    await expect(page).toHaveURL(/\/editor$/);
    await expect(page.getByTestId('canvas')).toBeVisible();
  });

  test('nav links scroll to their sections', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Shortcuts' })
      .click();
    await expect(page).toHaveURL(/#shortcuts$/);
    await expect(page.getByRole('heading', { name: 'Fast from the keyboard' })).toBeInViewport();
  });

  test('feature cards reveal as they scroll into view', async ({ page }) => {
    await page.goto('/');
    const card = page.getByRole('heading', { name: 'Accessible by default' });
    await card.scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
    await expect
      .poll(() => card.evaluate((el) => Number(getComputedStyle(el.closest('li') ?? el).opacity)))
      .toBeGreaterThan(0.95);
  });

  test('with reduced motion, everything is shown complete and still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const hero = page.getByRole('img', { name: /flow diagram drawing itself/ });
    await expect(hero).toBeVisible();
    // No looping particles, and the CTA is usable straight away.
    await expect(hero.locator('animateMotion')).toHaveCount(0);
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Open editor' }).first(),
    ).toBeVisible();
    // "How it works" is a normal section, not a tall scroll-scrubbed one.
    const height = await page
      .locator('#how-it-works')
      .evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThan(1600);
  });

  test('has no horizontal scrolling on a phone, and lays the hero out top to bottom', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const box = await page.getByRole('img', { name: /flow diagram drawing itself/ }).boundingBox();
    expect(box && box.height > box.width).toBe(true);
  });

  test('the theme toggle switches the landing page to dark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('the launch video is served and can play', async ({ page, request }) => {
    await page.goto('/');
    const video = page.getByLabel(/FlowSketch launch video/);
    await video.scrollIntoViewIfNeeded();
    await expect(video).toBeVisible();
    const src = await video.getAttribute('src');
    const poster = await video.getAttribute('poster');
    const media = await request.get(src ?? '');
    expect(media.ok()).toBe(true);
    expect(media.headers()['content-type']).toContain('video/mp4');
    expect((await request.get(poster ?? '')).ok()).toBe(true);
    // The browser can decode it: metadata loads and reports the 20 s length.
    await video.evaluate((el: HTMLVideoElement) => {
      el.preload = 'metadata';
      el.load();
    });
    await expect
      .poll(() => video.evaluate((el: HTMLVideoElement) => Math.round(el.duration)))
      .toBe(20);
  });
});
