---
name: showreel
description: Nishant's workflow for turning a web app into a 15–25 second product video recorded from the real running app, then publishing it on the app's site and in its README. Use when asked for a showreel, demo video, launch video, promo clip or "a video of the app", or to re-record one after the UI changed.
---

# showreel

Make a short product video from the **real app**, never a mock-up. The footage is the app itself, recorded in a headless browser. Then wrap it in a time-driven stage (titles, captions, camera moves), add a synthesised soundtrack, encode it, and ship it.

Everything goes in `showreel-output/` at the project root. Add that folder to `.gitignore` before you start. Raw material goes in `showreel-output/work/`.

## Defaults

| Setting | Default                                             |
| ------- | --------------------------------------------------- |
| Length  | 20 s (stay within 15–25 s)                          |
| Frame   | 1920×1080, 30 fps (`vertical` = 1080×1920 if asked) |
| Theme   | the app's dark theme, if it has one                 |
| Music   | 120 BPM, so one beat = 0.5 s and one bar = 2 s      |

## 1. Understand the product (read, don't run yet)

Read the README, the landing page, the theme tokens (exact hex colours, font stack) and the routes. Then write down, in one line each:

- **What it is**, in words a stranger understands.
- **The money shot**: the one moment that makes people say "oh, nice". For FlowSketch that was typing 6 × 7 into a calculator node and watching 42 travel down a wire and become 49.56.
- **Two or three supporting moments**, each a real interaction: open → act → result.
- **How to drive each one**: the selectors, keys and templates. Look in the e2e tests first, because they already click through the app.

Never put real user data, emails, tokens or internal URLs on screen. Use seed or template content.

## 2. Storyboard: `showreel-output/plan.md`

The shape that works:

1. **Hook (≈3 s)**: the product's own headline, animated, with one small motif from the product.
2. **Two or three demo scenes (≈4 s each)**: real footage, each with a short caption of at most 6 words.
3. **Outro (≈3.5 s)**: logo, one honest line about what makes it special, and the URL.

Rules I hold myself to:

- **Cuts land on beats.** At 120 BPM every cut is a multiple of 0.5 s.
- **Captions are readable.** Count about 0.3 s per word from the moment the full line is visible.
- **Show, don't claim.** Use no numbers or features the app doesn't actually have.
- **Every frozen frame could be a thumbnail.**

## 3. Record the real app: `scripts/record.mjs`

Build and serve the production bundle (for Vite: `npm run build && npx vite preview --port <free port>`). Then write `showreel-output/work/record.mjs`. It imports `record` from this skill's `scripts/record.mjs` and runs one `record(...)` call per scene:

```js
import { record } from '../../.claude/skills/showreel/scripts/record.mjs';
await record({
  url: 'http://localhost:4317/editor',
  out: new URL('./clip-pipeline', import.meta.url).pathname,
  ready: (page) => page.getByTestId('canvas').waitFor(),
  script: async (page, mark) => {
    await page.keyboard.press('t');
    mark('insert'); // named moment, used to line up cuts
    await page.getByRole('button', { name: /CI\/CD/ }).click();
    await page.waitForTimeout(2500);
  },
});
```

- The recorder uses a CDP screencast, so you get real-time frames (~40–60 fps) with timestamps. It's far smoother than a screenshot loop.
- Record at viewport 1440×810 with scale 4/3. That gives 1920×1080 pixels and readable UI text.
- **Mark every event.** The stage looks frames up as "mark + offset", so retakes don't shift the edit.
- Afterwards, open three or four frames from each clip and look at them before going on.

## 4. Build the stage: `showreel-output/work/stage.html`

Start from `stage-template.html` in this skill. The contract:

- `window.init(data)` receives the clip indexes.
- `window.render(t)` draws the frame for time `t` in seconds and resolves once its images are decoded.
- The output must depend **only** on `t`: no CSS transitions, no `Date.now()`.

Techniques that worked:

- Put footage in a rounded "window" with a soft shadow on the product's background colour and glow.
- **Camera moves** are a `translate + scale` on the frame image, clamped so the frame always covers the window. Zoom in on small diagrams; don't let them float in empty space.
- **Change scenes by dipping through the background** (fade out, then fade in). A plain crossfade between two busy UIs turns to mud.
- Pull the caption colours from the app's own tokens.

Check before rendering everything:

```bash
node .claude/skills/showreel/scripts/render.mjs showreel-output/work/stage.html showreel-output/work --data showreel-output/work/clips.json --stills 1 2.9 4.3 7.2 10.9 13 16.4 18.5
```

Pick still times at **mid-transition** as well as mid-scene. Tile them into one contact sheet (`ffmpeg ... -vf "scale=640:-1,tile=4x4"`) and look for overflow, collisions, low contrast and tiny UI. Fix the problems, then render all frames by running the same command without `--stills`.

## 5. Soundtrack: `scripts/synth.py`

```bash
python3 .claude/skills/showreel/scripts/synth.py showreel-output/work/music.wav \
  --duration 20 --bpm 120 --chords "Am F C G" --drums 3 16.5 \
  --cuts 3 7 11 16.5 --clicks 12 12.43 12.84 13.26
```

It uses only the standard library (no numpy) and takes a few seconds. You get a pad, plucked arpeggio, bass, soft kick and hats between the `--drums` times, a swell and tick on every cut, quiet tuned clicks at UI presses, and a ring-out ending. Take the click times from the clip marks, so the sound matches the on-screen press.

## 6. Encode: `scripts/encode.sh`

```bash
bash .claude/skills/showreel/scripts/encode.sh showreel-output 456   # 456 = poster frame index
```

- It finds ffmpeg on PATH. If there isn't one, it uses `uv run --with imageio-ffmpeg`, which caches a static binary without installing anything. **Ask before fetching.**
- It copies the poster frame to `poster.jpg` and also writes it over frame 0, so platforms show a settled thumbnail.
- It encodes H.264 `yuv420p` in **TV range, BT.709**. JPEG frames otherwise produce `yuvj420p`, which some browsers show washed out. It also uses `+faststart`.
- It verifies the output: exactly `duration × fps` frames, and the expected duration. Also extract one or two frames at known times and look at them.

## 7. Ship it

- **Site:** put the video in `public/media/<name>.mp4` with a ~1280 px JPEG poster. Use a `<video controls playsInline preload="none" poster=…>` and **no autoplay** (it has sound). Give it a descriptive `aria-label` and a download link as fallback content, in a section with its own `id` so it can be deep-linked.
- **README:** GitHub won't play a repo MP4 inline. Use a poster with a play button (render it from a small HTML page) that links to the MP4 on the live site, plus a one-line caption with the direct link.
- **Tests:** add a unit test for the video's attributes (src, poster, controls, `preload="none"`, no autoplay). Add an e2e test that the MP4 is served as `video/mp4` and that the browser reads its duration.
- Follow the repo's normal flow: branch, verify, PR, CI green, merge. Then `curl -I` the live MP4.
- Write a 1–3 sentence `showreel-output/share-copy.txt` for LinkedIn or X. Make it specific to the product, with no hype phrases.

## Gotchas I've hit

- A leftover `vite preview` holds Vite's lock, and Playwright's `webServer` then fails. Stop your own preview before running e2e.
- `eslint .` and `prettier --check .` pick up `showreel-output/` unless it's ignored.
- A bare `cat` in a shell pipeline waits on stdin forever.
- Quote URLs with `?` in zsh (`gh api "repos/...?ref=..."`).
