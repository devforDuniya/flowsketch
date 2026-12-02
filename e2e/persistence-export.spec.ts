import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, openEmptyEditor, test } from './fixtures.ts';

const NODES = '[data-node-id]';

async function createLabelledNode(page: Page, x: number, y: number, label: string) {
  await page.mouse.dblclick(x, y);
  await page.locator(NODES).last().dblclick();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(label);
  await page.keyboard.press('Enter');
}

async function exportAs(page: Page, option: string) {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: option }).click();
  const download = await downloadPromise;
  const path = await download.path();
  return { download, contents: await readFile(path) };
}

test.describe('persistence and export', () => {
  test('reloading the page restores the autosaved diagram', async ({ page }) => {
    await openEmptyEditor(page);
    await createLabelledNode(page, 300, 300, 'Saved');
    await page.mouse.dblclick(700, 300);
    await expect(page.locator(NODES)).toHaveCount(2);

    // Reload immediately: relies on the pagehide flush, not the debounce timer.
    await page.reload();
    await expect(page.locator(NODES)).toHaveCount(2);
    await expect(page.getByLabel('Node: Saved')).toBeVisible();
  });

  test('an invalid saved diagram falls back to an empty canvas with a warning', async ({
    page,
    consoleProblems,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('flowsketch:diagram', '{"version":1,"nodes":"broken"}');
    });
    await page.goto('/editor');
    await expect(page.getByText('Double-click anywhere to add a node')).toBeVisible();
    await expect(page.locator(NODES)).toHaveCount(0);

    // The warning is expected here; check it, then clear it so the fixture passes.
    expect(consoleProblems).toEqual([
      expect.stringMatching(
        /^\[warning\] \[FlowSketch\] Ignoring the saved diagram because it is invalid/,
      ),
    ]);
    consoleProblems.length = 0;
  });

  test('SVG export downloads a file whose root element is <svg>', async ({ page }) => {
    await openEmptyEditor(page);
    await createLabelledNode(page, 400, 300, 'Exported');
    const { download, contents } = await exportAs(page, 'SVG image');
    expect(download.suggestedFilename()).toMatch(/^flowsketch-\d{4}-\d{2}-\d{2}\.svg$/);

    const text = contents.toString('utf8');
    const rootName = await page.evaluate((svg) => {
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      return doc.querySelector('parsererror') ? 'parse error' : doc.documentElement.localName;
    }, text);
    expect(rootName).toBe('svg');
    expect(text).toContain('Exported');
  });

  test('PNG export downloads a real PNG image', async ({ page }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(400, 300);
    const { download, contents } = await exportAs(page, 'PNG image (2×)');
    expect(download.suggestedFilename()).toMatch(/\.png$/);
    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    expect([...contents.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    // IHDR width/height (big-endian at bytes 16–23) are 2× the SVG size: 160+64 by 64+64.
    expect(contents.readUInt32BE(16)).toBe(448);
    expect(contents.readUInt32BE(20)).toBe(256);
  });

  test('exported JSON can be imported back after the diagram is cleared', async ({ page }) => {
    await openEmptyEditor(page);
    await createLabelledNode(page, 300, 300, 'Round trip');
    const { download } = await exportAs(page, 'JSON file');
    const path = await download.path();

    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await expect(page.locator(NODES)).toHaveCount(0);

    await page.getByTestId('import-input').setInputFiles(path);
    await expect(page.getByLabel('Node: Round trip')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Imported' })).toBeVisible();
  });

  test('importing an invalid file shows an error and keeps the diagram', async ({ page }) => {
    await openEmptyEditor(page);
    await page.mouse.dblclick(400, 300);
    await page.getByTestId('import-input').setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ definitely not json'),
    });
    await expect(page.getByRole('alert')).toContainText(
      'Couldn\'t import "broken.json". The file is not valid JSON.',
    );
    await expect(page.locator(NODES)).toHaveCount(1);
  });
});
