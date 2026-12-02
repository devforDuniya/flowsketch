import { expect, openEmptyEditor, test } from './fixtures.ts';

const NODES = '[data-node-id]';
const EDGES = '[data-edge-id]';

test.describe('studio', () => {
  test('a template can be inserted from the empty state and builds a real diagram', async ({
    page,
  }) => {
    await openEmptyEditor(page);
    await page.getByRole('button', { name: 'Start from a template' }).click();
    const dialog = page.getByRole('dialog', { name: 'Start from a template' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Sign-up funnel/ }).click();

    await expect(dialog).toBeHidden();
    await expect(page.locator(NODES)).toHaveCount(6);
    await expect(page.locator(EDGES)).toHaveCount(6);
    await expect(page.getByLabel('Node: Email verified?')).toBeVisible();
  });

  test('playing the flow shows a moving particle and then stops by itself', async ({ page }) => {
    await openEmptyEditor(page);
    await page.keyboard.press('t');
    await page.getByRole('button', { name: /CI\/CD pipeline/ }).click();
    await page.keyboard.press('Escape'); // clear the selection: play from the real entry point

    await page.getByRole('button', { name: 'Play flow' }).click();
    const particle = page.getByTestId('flow-particle').first();
    await expect(particle).toBeVisible();
    // Poll rather than sample twice: robust to slow frames under parallel load.
    const head = particle.locator('circle').last();
    const start = await head.getAttribute('cx');
    await expect.poll(() => head.getAttribute('cx'), { timeout: 2000 }).not.toBe(start);

    await expect(page.getByTestId('flow-overlay')).toBeHidden({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Play flow' })).toBeVisible();
  });

  test('tidy up arranges a scrambled chain left to right, and one undo restores it', async ({
    page,
  }) => {
    await openEmptyEditor(page);
    // Three nodes placed right-to-left, then chained first → second → third.
    const positions: [number, number][] = [
      [900, 250],
      [550, 450],
      [250, 250],
    ];
    for (const [x, y] of positions) await page.mouse.dblclick(x, y);
    const nodes = page.locator(NODES);
    const port = async (i: number, side: string) => {
      const b = await nodes.nth(i).locator(`[data-port="${side}"] circle`).last().boundingBox();
      if (!b) throw new Error('no port');
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    for (const [a, b] of [
      [0, 1],
      [1, 2],
    ] as const) {
      await nodes.nth(a).hover();
      const from = await port(a, 'left');
      const to = await port(b, 'right');
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 8 });
      await page.mouse.up();
    }
    await expect(page.locator(EDGES)).toHaveCount(2);
    // World positions live in each node's transform; screen boxes would also
    // reflect the view, which tidy-up moves (and undo intentionally doesn't).
    const worldPosition = () => nodes.nth(0).getAttribute('transform');
    const before = await worldPosition();

    await page.keyboard.press('Escape');
    await page.keyboard.press('l');
    await expect
      .poll(async () => {
        const [a, b, c] = await Promise.all([0, 1, 2].map((i) => nodes.nth(i).boundingBox()));
        return (a?.x ?? 0) < (b?.x ?? 0) && (b?.x ?? 0) < (c?.x ?? 0);
      })
      .toBe(true);

    expect(await worldPosition()).not.toBe(before);
    await page.keyboard.press('ControlOrMeta+z');
    expect(await worldPosition()).toBe(before);
  });
});
