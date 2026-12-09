import { expect, test } from './fixtures.ts';

test.describe('flow timeline', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/editor');
    await page.getByTestId('canvas').waitFor();
    await page.keyboard.press('t');
    await page.getByRole('button', { name: /Live data flow/ }).click();
    await page.keyboard.press('Escape');
    const calc = page.locator('[data-widget-type="calculator"]');
    await calc.getByTestId('widget-shield').click();
    const keys = page.frameLocator('[data-widget-type="calculator"] iframe');
    for (const key of ['6', '×', '7', '='])
      await keys.getByRole('button', { name: key, exact: true }).click();
    await expect(
      page.locator('[data-widget-type="script"]').first().getByTestId('widget-output'),
    ).toHaveText('49.56');
  });

  test('steps back to the moment 42 left the calculator, then returns to live', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Flow timeline' }).click();
    const timeline = page.getByRole('region', { name: 'Flow timeline' });
    const status = timeline.getByTestId('timeline-status');
    await expect(status).toContainText(/^Live · \d+ values recorded$/);

    // Newest first: the tax script's 49.56, then the calculator's 42.
    await timeline.getByRole('button', { name: 'Previous value' }).click();
    await expect(status).toContainText('Add 18% tax sent 49.56 along 1 wire');
    await timeline.getByRole('button', { name: 'Previous value' }).click();
    await expect(status).toContainText('Calculator sent 42 along 1 wire');

    // The canvas is showing that moment: the calculator glows, its wire
    // carries 42, and the tax script hasn't produced 49.56 yet.
    await expect(page.locator('[data-widget-type="calculator"][data-sent]')).toHaveCount(1);
    const carrying = page.locator('[data-edge-id][data-carrying]');
    await expect(carrying).toHaveCount(1);
    await expect(carrying).toContainText('42');
    const tax = page.locator('[data-widget-type="script"]').first();
    await expect(tax.getByTestId('widget-output')).not.toHaveText('49.56');
    await expect(page.getByTestId('widget-history').first()).toBeVisible();

    await timeline.getByRole('button', { name: 'Back to live' }).click();
    await expect(status).toContainText(/^Live/);
    await expect(tax.getByTestId('widget-output')).toHaveText('49.56');
    await expect(page.getByTestId('widget-history')).toHaveCount(0);
    await expect(page.locator('[data-edge-id][data-carrying]')).toHaveCount(0);
  });

  test('replay sends the recorded values along the wires again, then returns to live', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Flow timeline' }).click();
    const timeline = page.getByRole('region', { name: 'Flow timeline' });
    await timeline.getByRole('button', { name: 'Replay values' }).click();
    await expect(timeline.getByRole('button', { name: 'Stop replay' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('data-pulses')).toBeVisible();
    await expect(timeline.getByTestId('timeline-status')).toContainText(/^Live/, {
      timeout: 20_000,
    });
    await expect(timeline.getByRole('button', { name: 'Replay values' })).toBeVisible();
  });

  test('clearing the canvas also clears the timeline', async ({ page }) => {
    await page.getByRole('button', { name: 'Flow timeline' }).click();
    await page.getByRole('button', { name: 'Clear canvas' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Clear/ }).click();
    await expect(page.getByTestId('timeline-status')).toContainText('No values yet');
  });
});
