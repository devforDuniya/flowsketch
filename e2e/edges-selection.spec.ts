import type { Page } from '@playwright/test';
import { boxOf, expect, openEmptyEditor, test } from './fixtures.ts';

const NODES = '[data-node-id]';
const EDGES = '[data-edge-id]';

async function addNode(page: Page, x: number, y: number) {
  await page.mouse.dblclick(x, y);
}

/** Centre of a port's visible dot on screen. */
async function portCenter(page: Page, nodeIndex: number, side: string) {
  const box = await page
    .locator(NODES)
    .nth(nodeIndex)
    .locator(`[data-port="${side}"] circle`)
    .last()
    .boundingBox();
  if (!box) throw new Error(`port ${side} of node ${nodeIndex} has no box`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function dragBetween(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
}

test.describe('edges and selection', () => {
  test('dragging from a port to a port on another node creates exactly one edge', async ({
    page,
  }) => {
    await openEmptyEditor(page);
    await addNode(page, 250, 300);
    await addNode(page, 650, 300);
    await page.locator(NODES).first().hover();

    const from = await portCenter(page, 0, 'right');
    const to = await portCenter(page, 1, 'left');
    await dragBetween(page, from, to);
    await expect(page.locator(EDGES)).toHaveCount(1);

    // Connecting the same pair again must not create a duplicate.
    await page.locator(NODES).first().hover();
    await dragBetween(page, await portCenter(page, 0, 'bottom'), await portCenter(page, 1, 'top'));
    await expect(page.locator(EDGES)).toHaveCount(1);
  });

  test('releasing a connection on empty space creates no edge', async ({ page }) => {
    await openEmptyEditor(page);
    await addNode(page, 250, 300);
    await addNode(page, 650, 300);
    await page.locator(NODES).first().hover();
    await dragBetween(page, await portCenter(page, 0, 'right'), { x: 450, y: 550 });
    await expect(page.locator(EDGES)).toHaveCount(0);
  });

  test('undo and redo restore the diagram', async ({ page }) => {
    await openEmptyEditor(page);
    await addNode(page, 300, 300);
    await addNode(page, 600, 300);
    await expect(page.locator(NODES)).toHaveCount(2);

    // Move the second node, then undo the move, then undo its creation.
    const before = await boxOf(page, `${NODES} >> nth=1`);
    await dragBetween(
      page,
      { x: before.x + 30, y: before.y + 30 },
      { x: before.x + 130, y: before.y + 90 },
    );
    const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
    await page.keyboard.press(`${mod}+z`);
    const undone = await boxOf(page, `${NODES} >> nth=1`);
    expect(undone.x).toBeCloseTo(before.x, 0);
    expect(undone.y).toBeCloseTo(before.y, 0);

    await page.keyboard.press(`${mod}+z`);
    await expect(page.locator(NODES)).toHaveCount(1);

    await page.keyboard.press(`${mod}+Shift+z`);
    await expect(page.locator(NODES)).toHaveCount(2);
    await page.keyboard.press('Control+y');
    const redone = await boxOf(page, `${NODES} >> nth=1`);
    expect(redone.x).toBeCloseTo(before.x + 100, 0);
  });

  test('shortcuts do not fire while editing a label', async ({ page }) => {
    await openEmptyEditor(page);
    await addNode(page, 400, 300);
    const node = page.locator(NODES).first();
    await node.dblclick();
    const input = page.getByRole('textbox', { name: 'Node label' });
    await expect(input).toBeFocused();

    await page.keyboard.type('gap');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Delete');
    await page.keyboard.press('?');
    await page.keyboard.press('Enter');

    await expect(page.locator(NODES)).toHaveCount(1);
    await expect(node).toHaveAttribute('aria-label', 'Node: ga?');
    await expect(page.getByRole('button', { name: 'Snap to grid' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('a marquee selects the nodes it touches and Delete removes them with their edges', async ({
    page,
  }) => {
    await openEmptyEditor(page);
    await addNode(page, 250, 250);
    await addNode(page, 550, 250);
    await addNode(page, 850, 250);
    await page.locator(NODES).first().hover();
    await dragBetween(page, await portCenter(page, 0, 'right'), await portCenter(page, 1, 'left'));
    await expect(page.locator(EDGES)).toHaveCount(1);

    // Empty-space drag from above-left of node 0 to just inside node 1.
    await dragBetween(page, { x: 120, y: 150 }, { x: 500, y: 270 });
    await expect(page.locator(`${NODES}[data-selected]`)).toHaveCount(2);

    await page.keyboard.press('Delete');
    await expect(page.locator(NODES)).toHaveCount(1);
    await expect(page.locator(EDGES)).toHaveCount(0);
  });

  test('? opens the keyboard shortcuts dialog and Escape closes it', async ({ page }) => {
    await openEmptyEditor(page);
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});
