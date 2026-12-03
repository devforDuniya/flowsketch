import { expect, test } from './fixtures.ts';

test.describe('visible controls', () => {
  test('add, undo, redo and clear work from buttons, and clearing can be undone', async ({
    page,
  }) => {
    await page.goto('/editor');
    const nodes = page.locator('[data-node-id]');
    await page.getByRole('button', { name: 'Add node' }).click();
    await page.getByRole('button', { name: 'Add node' }).click();
    await expect(nodes).toHaveCount(2);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(nodes).toHaveCount(1);
    await page.getByRole('button', { name: 'Redo' }).click();
    await expect(nodes).toHaveCount(2);

    await page.getByRole('button', { name: 'Clear canvas' }).click();
    const dialog = page.getByRole('dialog', { name: 'Clear the canvas?' });
    await expect(dialog).toContainText('2 nodes');
    await dialog.getByRole('button', { name: 'Clear canvas' }).click();
    await expect(nodes).toHaveCount(0);
    await expect(page.getByText(/Canvas cleared/)).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(nodes).toHaveCount(2);
  });

  test('on a phone, every control stays reachable with the properties sheet open', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/editor');
    await page.getByRole('button', { name: 'Add node' }).click();
    await expect(page.getByRole('complementary', { name: 'Properties' })).toBeVisible();
    const hidden = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '[aria-label="Canvas controls"] :is(button, a), [aria-label="Studio tools"] button',
        ),
      ]
        .filter((control) => {
          const r = control.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return !hit || !control.contains(hit);
        })
        .map((control) => control.getAttribute('aria-label')),
    );
    expect(hidden).toEqual([]);
  });
});
