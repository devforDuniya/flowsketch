import { boxOf, expect, openEmptyEditor, test } from './fixtures.ts';

const NODE = '[data-node-id]';

test.describe('canvas', () => {
  test('double-clicking empty space creates one node centred on the pointer', async ({ page }) => {
    const canvas = await openEmptyEditor(page);
    const canvasBox = await canvas.boundingBox();
    if (!canvasBox) throw new Error('canvas has no box');
    const click = { x: canvasBox.x + 400, y: canvasBox.y + 300 };

    await page.mouse.dblclick(click.x, click.y);

    await expect(page.locator(NODE)).toHaveCount(1);
    const node = await boxOf(page, NODE);
    expect(Math.abs(node.x + node.width / 2 - click.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(node.y + node.height / 2 - click.y)).toBeLessThanOrEqual(2);
  });

  test('dragging a node moves it by the distance the pointer travelled', async ({ page }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(300, 300);
    const before = await boxOf(page, NODE);
    const start = { x: before.x + before.width / 2, y: before.y + before.height / 2 };

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 150, start.y + 80, { steps: 12 });
    await page.mouse.up();

    const after = await boxOf(page, NODE);
    expect(after.x - before.x).toBeCloseTo(150, 0);
    expect(after.y - before.y).toBeCloseTo(80, 0);
  });

  test('a drag keeps working when the pointer leaves the canvas', async ({ page }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(200, 200);
    const before = await boxOf(page, NODE);

    await page.mouse.move(before.x + 20, before.y + 20);
    await page.mouse.down();
    // Off the top-left of the viewport, then back in.
    await page.mouse.move(-50, -50, { steps: 5 });
    await page.mouse.move(before.x + 120, before.y + 20, { steps: 5 });
    await page.mouse.up();

    const after = await boxOf(page, NODE);
    expect(after.x - before.x).toBeCloseTo(100, 0);
  });

  test('Ctrl + wheel zoom keeps the point under the cursor fixed (within 1px)', async ({
    page,
  }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(500, 350);
    const before = await boxOf(page, NODE);

    // A point inside the node, off-centre, so both axes are exercised.
    const cursor = { x: before.x + before.width * 0.8, y: before.y + before.height * 0.25 };
    const fraction = {
      x: (cursor.x - before.x) / before.width,
      y: (cursor.y - before.y) / before.height,
    };

    await page.mouse.move(cursor.x, cursor.y);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -300);
    await page.keyboard.up('Control');

    await expect(page.getByLabel('Zoom level')).not.toHaveText('100%');
    const after = await boxOf(page, NODE);
    expect(after.width).toBeGreaterThan(before.width);

    // The same fraction of the node must still sit under the cursor.
    const fixedX = after.x + after.width * fraction.x;
    const fixedY = after.y + after.height * fraction.y;
    expect(Math.abs(fixedX - cursor.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(fixedY - cursor.y)).toBeLessThanOrEqual(1);
  });

  test('the zoom buttons update the percentage shown in the toolbar', async ({ page }) => {
    await openEmptyEditor(page);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(page.getByLabel('Zoom level')).toHaveText('120%');
    await page.getByRole('button', { name: 'Reset zoom to 100%' }).click();
    await expect(page.getByLabel('Zoom level')).toHaveText('100%');
  });
});
