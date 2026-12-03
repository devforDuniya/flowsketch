import { expect, test } from './fixtures.ts';

test('two open tabs stay on the same diagram instead of overwriting each other', async ({
  page,
  context,
}) => {
  await page.goto('/editor');
  await expect(page.getByTestId('canvas')).toBeVisible();
  const other = await context.newPage();
  await other.goto('/editor');
  await expect(other.getByTestId('canvas')).toBeVisible();

  // Edit in the first tab…
  await page.mouse.dblclick(400, 300);
  await expect(page.locator('[data-node-id]')).toHaveCount(1);

  // …and the second tab picks it up (after the 400ms autosave) and says so.
  await expect(other.locator('[data-node-id]')).toHaveCount(1, { timeout: 5000 });
  await expect(other.getByRole('status').filter({ hasText: 'another tab' })).toBeVisible();

  // Editing in the second tab flows back the other way.
  await other.mouse.dblclick(700, 400);
  await expect(page.locator('[data-node-id]')).toHaveCount(2, { timeout: 5000 });
  await other.close();
});
