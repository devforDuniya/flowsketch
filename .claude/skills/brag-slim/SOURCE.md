# Source

`SKILL.md` is copied unchanged from [latent-spaces/brag](https://github.com/latent-spaces/brag/blob/06379432a9243c951dfcc051153be18d2d261044/skills/brag-slim/SKILL.md) (commit `0637943`), MIT licensed. The original licence is in `LICENSE` next to it.

Run it from the repo root in Claude Code with `/brag-slim` (or "let's /brag about this"). Output goes to `brag-output/`, which is git-ignored.

## What worked for FlowSketch

- **Browser:** the project's own Playwright (`node_modules/playwright-core`), recording the production build (`npm run build && npx vite preview`) with a CDP screencast.
- **ffmpeg:** not installed system-wide; `uv run --with imageio-ffmpeg` fetches a static binary into uv's cache without touching the system or the project.
- **Published video:** `public/media/flowsketch-launch.mp4` (landing page `#video` section) and `docs/launch-video.jpg` (README poster). Replace both when re-recording.
