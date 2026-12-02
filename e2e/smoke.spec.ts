import { expect, test } from '@playwright/test';

test('landing page links to the editor, and /editor loads directly', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Open editor' }).click();
  await expect(page).toHaveURL(/\/editor$/);
  await expect(page.getByRole('heading', { name: 'Editor' })).toBeVisible();

  // A full reload on a deep link must still render the app (SPA fallback).
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Editor' })).toBeVisible();
});
