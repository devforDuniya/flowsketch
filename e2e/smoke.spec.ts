import { expect, test } from './fixtures.ts';

test('landing page links to the editor, and /editor survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: 'Open editor' }).first().click();
  await expect(page).toHaveURL(/\/editor$/);
  await expect(page.getByTestId('canvas')).toBeVisible();

  // A full reload on a deep link must still render the app (SPA fallback).
  await page.reload();
  await expect(page.getByTestId('canvas')).toBeVisible();
});
