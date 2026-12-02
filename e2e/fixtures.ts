import { test as base, expect, type Page } from '@playwright/test';

/**
 * `test` with a guard: any console error or warning, or an uncaught page
 * error, fails the test. Enforces "no console errors or warnings".
 */
export const test = base.extend<{ consoleProblems: string[] }>({
  consoleProblems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') {
          problems.push(`[${message.type()}] ${message.text()}`);
        }
      });
      page.on('pageerror', (error) => problems.push(`[pageerror] ${error.message}`));
      await use(problems);
      expect(problems, 'console errors or warnings were logged').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function openEmptyEditor(page: Page) {
  await page.goto('/editor');
  const canvas = page.getByTestId('canvas');
  await expect(canvas).toBeVisible();
  return canvas;
}

export async function boxOf(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} has no bounding box`);
  return box;
}
