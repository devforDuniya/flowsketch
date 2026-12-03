import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

type Spec = Record<string, unknown> & { type: string };

/** Seeds a saved diagram of widgets (v2 format), optionally wired together. */
async function seed(
  page: Page,
  widgets: {
    id: string;
    label: string;
    x: number;
    y: number;
    w: number;
    h: number;
    widget: Spec;
  }[],
  wires: [string, string][] = [],
) {
  const doc = {
    version: 2,
    nodes: Object.fromEntries(
      widgets.map((n) => [
        n.id,
        {
          id: n.id,
          x: n.x,
          y: n.y,
          width: n.w,
          height: n.h,
          label: n.label,
          shape: 'rounded',
          fill: 'white',
          widget: n.widget,
        },
      ]),
    ),
    nodeOrder: widgets.map((n) => n.id),
    edges: Object.fromEntries(
      wires.map(([source, target], i) => [
        `w${i}`,
        { id: `w${i}`, source, sourcePort: 'right', target, targetPort: 'left' },
      ]),
    ),
  };
  await page.addInitScript((saved) => {
    // Init scripts run in every frame; widget iframes are sandboxed without
    // storage access (as intended), so seed from the top-level page only.
    if (window !== window.top) return;
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('flowsketch:diagram', saved);
      sessionStorage.setItem('seeded', '1');
    }
  }, JSON.stringify(doc));
  await page.goto('/editor');
  await expect(page.locator('[data-node-id]')).toHaveCount(widgets.length);
}

const widget = (page: Page, id: string) => page.locator(`[data-node-id="${id}"]`);
const output = (page: Page, id: string) => widget(page, id).getByTestId('widget-output');

async function select(page: Page, id: string) {
  await widget(page, id).getByTestId('widget-shield').click();
}

test.describe('live widgets', () => {
  test('a value typed into the calculator iframe flows through a script into a display', async ({
    page,
  }) => {
    await seed(
      page,
      [
        {
          id: 'calc',
          label: 'Calculator',
          x: 40,
          y: 80,
          w: 256,
          h: 380,
          widget: { type: 'calculator' },
        },
        {
          id: 'tax',
          label: 'Add tax',
          x: 380,
          y: 120,
          w: 320,
          h: 224,
          widget: { type: 'script', code: 'return Math.round(input * 1.18 * 100) / 100;' },
        },
        {
          id: 'total',
          label: 'Total',
          x: 780,
          y: 120,
          w: 320,
          h: 224,
          widget: { type: 'display' },
        },
      ],
      [
        ['calc', 'tax'],
        ['tax', 'total'],
      ],
    );
    await select(page, 'calc');
    const calc = page.frameLocator('[data-node-id="calc"] iframe');
    for (const key of ['6', '×', '7', '='])
      await calc.getByRole('button', { name: key, exact: true }).click();

    // The value visibly travels: a pulse carrying it is drawn on the wire.
    await expect(page.getByTestId('data-pulses')).toBeVisible();
    await expect(output(page, 'calc')).toHaveText('42');
    await expect(output(page, 'tax')).toHaveText('49.56');
    await expect(page.frameLocator('[data-node-id="total"] iframe').locator('strong')).toHaveText(
      '49.56',
    );
    // Each wire keeps a badge with the last value it carried.
    await expect(page.locator('[data-edge-id="w0"]')).toContainText('42');
    await expect(page.locator('[data-edge-id="w1"]')).toContainText('49.56');
  });

  test('connecting a wire delivers the current value immediately', async ({ page }) => {
    await seed(page, [
      {
        id: 'num',
        label: 'Units',
        x: 60,
        y: 120,
        w: 288,
        h: 200,
        widget: { type: 'number', min: 0, max: 100, step: 1, value: 37 },
      },
      { id: 'show', label: 'Show', x: 520, y: 120, w: 320, h: 224, widget: { type: 'display' } },
    ]);
    await expect(output(page, 'num')).toHaveText('37');

    await widget(page, 'num').hover();
    const from = await widget(page, 'num')
      .locator('[data-port="right"] circle')
      .last()
      .boundingBox();
    const to = await widget(page, 'show').locator('[data-port="left"] circle').last().boundingBox();
    if (!from || !to) throw new Error('ports not found');
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();

    await expect(page.locator('[data-edge-id]')).toHaveCount(1);
    await expect(page.frameLocator('[data-node-id="show"] iframe').locator('strong')).toHaveText(
      '37',
    );
  });

  test('a script error is shown, and an infinite loop is stopped without freezing the editor', async ({
    page,
  }) => {
    await seed(page, [
      {
        id: 's',
        label: 'Broken',
        x: 80,
        y: 120,
        w: 320,
        h: 224,
        widget: { type: 'script', code: 'return missingVariable + 1;' },
      },
    ]);
    await expect(widget(page, 's')).toContainText('ReferenceError');

    await select(page, 's');
    const editor = page.getByRole('textbox', { name: 'Script' });
    await editor.fill('while (true) {}');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(widget(page, 's')).toContainText('Stopped after 1.5 s', { timeout: 5000 });

    // The page stayed responsive the whole time: a new node can still be created.
    await page.keyboard.press('Escape');
    await page.mouse.dblclick(900, 600);
    await expect(page.locator('[data-node-id]')).toHaveCount(2);
  });

  test('a custom HTML app emits values through the SDK', async ({ page }) => {
    await seed(page, [
      {
        id: 'app',
        label: 'Dice',
        x: 80,
        y: 120,
        w: 336,
        h: 256,
        widget: {
          type: 'html',
          html: '<button id="go">Roll</button><script>go.onclick = () => flowsketch.emit(4);</script>',
        },
      },
    ]);
    await select(page, 'app');
    await page
      .frameLocator('[data-node-id="app"] iframe')
      .getByRole('button', { name: 'Roll' })
      .click();
    await expect(output(page, 'app')).toHaveText('4');
  });

  test('web page widgets load https pages and refuse to embed FlowSketch itself', async ({
    page,
    baseURL,
  }) => {
    await seed(page, [
      {
        id: 'web',
        label: 'Docs',
        x: 60,
        y: 100,
        w: 448,
        h: 320,
        widget: { type: 'url', url: 'https://example.com/' },
      },
      {
        id: 'self',
        label: 'Self',
        x: 560,
        y: 100,
        w: 448,
        h: 320,
        widget: { type: 'url', url: `${baseURL ?? ''}/editor` },
      },
    ]);
    await expect(widget(page, 'web').locator('iframe')).toHaveAttribute(
      'src',
      'https://example.com/',
    );
    await expect(widget(page, 'web').locator('iframe')).toHaveAttribute('sandbox', /allow-scripts/);
    await expect(widget(page, 'self')).toContainText(/Only https|escape the sandbox/);
    await expect(widget(page, 'self').locator('iframe')).toHaveCount(0);
  });

  test('ignores protocol messages from frames that are not the widget’s own', async ({ page }) => {
    await seed(page, [
      {
        id: 'num',
        label: 'Value',
        x: 60,
        y: 120,
        w: 288,
        h: 200,
        widget: { type: 'number', value: 5 },
      },
    ]);
    await expect(output(page, 'num')).toHaveText('5');
    // A foreign frame posts a perfectly formed output message to the editor.
    await page.evaluate(() => {
      const spy = document.createElement('iframe');
      spy.srcdoc = `<script>parent.postMessage({ protocol: 'flowsketch-widget', version: 1, type: 'output', value: 999 }, '*')</script>`;
      document.body.append(spy);
    });
    await page.waitForTimeout(500);
    await expect(output(page, 'num')).toHaveText('5');
  });

  test('widgets survive a reload and the pipeline recomputes', async ({ page }) => {
    await seed(
      page,
      [
        {
          id: 'num',
          label: 'Celsius',
          x: 40,
          y: 120,
          w: 288,
          h: 200,
          widget: { type: 'number', value: 100 },
        },
        {
          id: 'f',
          label: 'Fahrenheit',
          x: 400,
          y: 120,
          w: 320,
          h: 224,
          widget: { type: 'script', code: 'return input * 9 / 5 + 32;' },
        },
      ],
      [['num', 'f']],
    );
    await expect(output(page, 'f')).toHaveText('212');
    await page.reload();
    await expect(page.locator('[data-node-id]')).toHaveCount(2);
    await expect(output(page, 'f')).toHaveText('212');
  });

  test('the Add widget menu adds a selected, working widget', async ({ page }) => {
    await page.goto('/editor');
    await expect(page.getByTestId('canvas')).toBeVisible();
    await page.keyboard.press('w');
    await page.getByRole('menuitem', { name: /Number/ }).click();
    const added = page.locator('[data-widget-type="number"]');
    await expect(added).toBeVisible();
    await expect(page.locator('[data-node-id][data-selected]')).toHaveCount(1);
    await expect(added.getByTestId('widget-output')).toHaveText('42');
  });

  test('the widget menu stays on screen and scrolls in a short window', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 520 });
    await page.goto('/editor');
    await expect(page.getByTestId('canvas')).toBeVisible();
    await page.getByRole('button', { name: 'Add widget' }).click();
    const menu = page.getByRole('menu', { name: 'Widgets' });
    const box = await menu.boundingBox();
    if (!box) throw new Error('menu not visible');
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(520);
    expect(await menu.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);

    // The last item is reachable and works.
    await page.getByRole('menuitem', { name: /Web page/ }).click();
    await expect(page.locator('[data-widget-type="url"]')).toBeVisible();
  });

  test('widgets far off-screen still start, so pipelines compute without scrolling to them', async ({
    page,
  }) => {
    await seed(
      page,
      [
        {
          id: 'num',
          label: 'Far value',
          x: 5000,
          y: 4000,
          w: 288,
          h: 200,
          widget: { type: 'number', value: 8 },
        },
        {
          id: 'sq',
          label: 'Square',
          x: 5400,
          y: 4000,
          w: 320,
          h: 224,
          widget: { type: 'script', code: 'return input * input;' },
        },
      ],
      [['num', 'sq']],
    );
    await expect(output(page, 'num')).toHaveText('8');
    await expect(output(page, 'sq')).toHaveText('64');
  });
});
