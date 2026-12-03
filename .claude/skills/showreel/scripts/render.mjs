// Renders a time-driven stage page to JPEG frames.
//
//   node render.mjs <stage.html> <workDir> [--data clips.json] [--fps 30]
//        [--duration 20] [--size 1920x1080] [--stills 1 2.5 ...]
//
// The stage must define window.render(t) (async, resolves when the frame is
// drawn) and may define window.init(data). With --stills it writes
// <workDir>/stills/t<time>.jpg; otherwise <workDir>/frames/0000.jpg ...
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(join(process.cwd(), 'package.json'));
const pw = await import(pathToFileURL(require.resolve('playwright-core')).href);
const chromium = pw.chromium ?? pw.default.chromium;

const [stage, workDir, ...rest] = process.argv.slice(2);
if (!stage || !workDir) {
  console.error(
    'usage: render.mjs <stage.html> <workDir> [--data f] [--fps n] [--duration s] [--size WxH] [--stills t...]',
  );
  process.exit(2);
}
const opt = { fps: 30, duration: 20, size: '1920x1080', data: null, stills: null };
for (let i = 0; i < rest.length; i++) {
  const key = rest[i].replace(/^--/, '');
  if (key === 'stills') {
    opt.stills = rest.slice(i + 1).map(Number);
    break;
  }
  opt[key] = rest[++i];
}
const [width, height] = opt.size.split('x').map(Number);
const fps = Number(opt.fps);
const total = Math.round(fps * Number(opt.duration));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(pathToFileURL(resolve(stage)).href);
const data = opt.data ? JSON.parse(readFileSync(opt.data, 'utf8')) : null;
await page.evaluate(async (d) => {
  if (window.init) await window.init(d);
  await document.fonts.ready;
}, data);

const draw = (t) => page.evaluate((x) => window.render(x), t);
if (opt.stills) {
  const dir = join(workDir, 'stills');
  mkdirSync(dir, { recursive: true });
  for (const t of opt.stills) {
    await draw(t);
    await page.screenshot({ path: join(dir, `t${t}.jpg`), type: 'jpeg', quality: 90 });
  }
  console.log(`${opt.stills.length} stills → ${dir}`);
} else {
  const dir = join(workDir, 'frames');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < total; i++) {
    await draw(i / fps);
    await page.screenshot({
      path: join(dir, `${String(i).padStart(4, '0')}.jpg`),
      type: 'jpeg',
      quality: 94,
    });
    if (i % (fps * 5) === 0) process.stdout.write(`${(i / fps).toFixed(0)}s `);
  }
  console.log(`\n${total} frames → ${dir}`);
}
await browser.close();
if (errors.length) {
  console.error('stage errors:', errors);
  process.exit(1);
}
