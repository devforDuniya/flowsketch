// Records a scene of a real web app with a CDP screencast.
//
// Writes JPEG frames plus index.json ({ frames: [{ t, file }], marks }) into
// `out`. Frame timestamps and marks share one clock (epoch seconds), so a
// stage can ask for "the frame at mark + offset".
//
// Playwright is resolved from the current project, so run from the repo root.
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(join(process.cwd(), 'package.json'));
const pw = await import(pathToFileURL(require.resolve('playwright-core')).href);
const chromium = pw.chromium ?? pw.default.chromium;

/**
 * @param {object} o
 * @param {string} o.url            page to open
 * @param {string} o.out            output folder for this clip (recreated)
 * @param {(page) => Promise<void>} [o.ready]  waits until the app is usable
 * @param {(page, mark: (label: string) => void) => Promise<void>} o.script
 * @param {{width: number, height: number}} [o.viewport]  CSS pixels
 * @param {number} [o.scale]        device scale factor (4/3 → 1920×1080)
 * @param {'dark' | 'light'} [o.colorScheme]
 * @param {number} [o.quality]      JPEG quality
 */
export async function record({
  url,
  out,
  ready,
  script,
  viewport = { width: 1440, height: 810 },
  scale = 4 / 3,
  colorScheme = 'dark',
  quality = 92,
}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));

  await page.goto(url);
  if (ready) await ready(page);
  await page.waitForTimeout(600);

  const cdp = await context.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const file = `${String(frames.length).padStart(5, '0')}.jpg`;
    writeFileSync(join(out, file), Buffer.from(data, 'base64'));
    frames.push({ t: metadata.timestamp, file });
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality,
    maxWidth: Math.round(viewport.width * scale),
    maxHeight: Math.round(viewport.height * scale),
  });

  const marks = {};
  const mark = (label) => (marks[label] = Date.now() / 1000);
  await page.waitForTimeout(300);
  mark('start');
  await script(page, mark);
  mark('end');
  await cdp.send('Page.stopScreencast');
  await browser.close();

  writeFileSync(join(out, 'index.json'), JSON.stringify({ frames, marks }));
  const seconds = marks.end - marks.start;
  console.log(
    `${out}: ${frames.length} frames, ${seconds.toFixed(1)} s (${(frames.length / seconds).toFixed(0)} fps)`,
    problems.length ? `\n  console errors: ${problems.join(' | ')}` : '',
  );
  return { frames, marks, problems };
}
