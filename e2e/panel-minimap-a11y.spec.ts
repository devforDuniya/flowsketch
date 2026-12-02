import { boxOf, expect, openEmptyEditor, test } from './fixtures.ts';

const NODES = '[data-node-id]';

test.describe('minimap', () => {
  test.use({ deviceScaleFactor: 2 });

  test('draws the diagram sharply for the device pixel ratio', async ({ page }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(300, 300);
    await page.mouse.dblclick(700, 450);
    const minimap = page.getByTestId('minimap');
    await expect(minimap).toBeVisible();

    const info = await minimap.evaluate(async (canvas: HTMLCanvasElement) => {
      // Wait for the scheduled animation frame to draw.
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const context = canvas.getContext('2d');
      if (!context) return null;
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      let painted = 0;
      for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 0) > 0) painted++;
      return { width: canvas.width, height: canvas.height, painted };
    });
    expect(info).not.toBeNull();
    // 200×136 CSS px at devicePixelRatio 2.
    expect(info?.width).toBe(400);
    expect(info?.height).toBe(272);
    expect(info?.painted).toBeGreaterThan(500);
  });

  test('clicking the minimap moves the view', async ({ page }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(300, 300);
    const before = await boxOf(page, NODES);
    const minimap = await boxOf(page, '[data-testid="minimap"]');
    await page.mouse.click(minimap.x + 10, minimap.y + 10);
    const after = await boxOf(page, NODES);
    expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeGreaterThan(20);
  });
});

test.describe('properties panel', () => {
  test('changes the fill and shape of the selected node', async ({ page }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(400, 300);
    const panel = page.getByRole('complementary', { name: 'Properties' });
    await expect(panel).toBeVisible();

    // Click the visible tiles (labels), as a user would.
    await panel.getByTitle('Green').click();
    await panel.getByTitle('Diamond').click();
    await expect(panel.getByRole('radio', { name: 'Green' })).toBeChecked();
    const node = page.locator(NODES).first();
    await expect(node.locator('polygon')).toHaveAttribute('fill', '#bbf7d0');
  });
});

test.describe('theme', () => {
  test('the dark theme is applied and remembered across a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openEmptyEditor(page);
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  });

  test('follows the operating system when no theme was chosen', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openEmptyEditor(page);
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});

test.describe('keyboard access', () => {
  test('Tab reaches a node, which can then be moved with arrow keys and renamed with Enter', async ({
    page,
  }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(400, 300);
    await page.keyboard.press('Escape');
    const node = page.locator(NODES).first();
    const before = await boxOf(page, NODES);

    // Tab until the node has focus (toolbar buttons come first).
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      if (await node.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(node).toBeFocused();
    await expect(node).toHaveAttribute('data-selected', 'true');

    await page.keyboard.press('Shift+ArrowRight');
    const after = await boxOf(page, NODES);
    expect(after.x - before.x).toBeCloseTo(10, 0);

    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Node label' })).toBeFocused();
  });
});
