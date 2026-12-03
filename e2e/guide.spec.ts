import { expect, test } from './fixtures.ts';

test.describe('architecture guide', () => {
  test('the editor links home and to the guide', async ({ page }) => {
    await page.goto('/editor');
    await page.getByRole('link', { name: 'How FlowSketch works' }).click();
    await expect(page).toHaveURL(/\/architecture$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('How FlowSketch works');

    await page.goto('/editor');
    await page.getByRole('link', { name: 'Home' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Sketch flows');
  });

  test('the chapter list jumps to a chapter and marks it as current', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/architecture');
    const toc = page.getByRole('navigation', { name: 'Chapters' });
    const link = toc.getByRole('link', { name: 'How a value travels' });
    await link.click();
    await expect(page).toHaveURL(/#value-journey$/);
    await expect(
      page.getByRole('heading', { level: 2, name: 'How a value travels' }),
    ).toBeInViewport();
    await expect(link).toHaveAttribute('aria-current', 'true');
  });

  test('a deep link opens at its chapter, also after a reload', async ({ page }) => {
    await page.goto('/architecture#scripts');
    const heading = page.getByRole('heading', { level: 2, name: 'Scripts with a time limit' });
    await expect(heading).toBeInViewport();
    await page.reload();
    await expect(heading).toBeInViewport();
  });

  test('section links in the nav work from the guide', async ({ page }) => {
    await page.goto('/architecture');
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Shortcuts' })
      .click();
    await expect(page).toHaveURL(/\/#shortcuts$/);
    await expect(page.getByRole('heading', { name: 'Fast from the keyboard' })).toBeInViewport();
  });

  test('fits a phone screen without sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/architecture');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('with reduced motion, diagrams are drawn without moving particles', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/architecture');
    await expect(page.getByRole('img').first()).toBeVisible();
    await expect(page.locator('#guide-content animateMotion')).toHaveCount(0);
  });
});
