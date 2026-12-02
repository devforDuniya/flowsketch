# FlowSketch

[![CI](https://github.com/devforDuniya/flowsketch/actions/workflows/ci.yml/badge.svg)](https://github.com/devforDuniya/flowsketch/actions/workflows/ci.yml)

FlowSketch is a browser-based diagram editor built from scratch on SVG. You can create nodes, connect them with curved edges, pan and zoom, undo and redo, and export to SVG, PNG or JSON. It uses no diagram or graph library: rendering, hit-testing, pan/zoom math and edge geometry are all hand-written, and a Canvas minimap shows the whole diagram.

**Live demo:** _coming soon_

> 🚧 Work in progress. This README is filled in phase by phase; screenshots and a GIF arrive with the finished editor.

## Features

_To be written as features land._

## Keyboard shortcuts

_To be written._

## Architecture

_To be written: coordinate systems, state shape, undo/redo with Immer patches, rendering and performance decisions, tradeoffs, known limitations._

## Tech stack

Vite · React 19 · TypeScript (strict) · React Router · Tailwind CSS v4 · Framer Motion · Zustand + Immer · Zod · Vitest + React Testing Library · Playwright · ESLint + Prettier · GitHub Actions

## Getting started

Requires Node.js 22 or newer (CI uses the version in `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Command             | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Start the dev server                                 |
| `npm run build`     | Typecheck and build to `dist/`                       |
| `npm run preview`   | Serve the production build                           |
| `npm run lint`      | ESLint (type-aware), zero warnings allowed           |
| `npm run typecheck` | TypeScript project build, no emit                    |
| `npm test`          | Unit tests (Vitest)                                  |
| `npm run test:e2e`  | End-to-end tests (Playwright, Chromium)              |
| `npm run check`     | Lint, format check, typecheck, unit tests, and build |

First-time e2e setup: `npx playwright install chromium`.

## How to verify

_To be written: numbered manual steps with the expected result for each feature._

## Author

Built by Nishant Prabhat · [GitHub](https://github.com/devforDuniya) · [Portfolio](https://nishant-portfolio-one.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/nishant-prabhat-b2383421b/)

## License

[MIT](./LICENSE)
