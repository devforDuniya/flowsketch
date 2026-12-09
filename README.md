# FlowSketch

[![CI](https://github.com/devforDuniya/flowsketch/actions/workflows/ci.yml/badge.svg)](https://github.com/devforDuniya/flowsketch/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

FlowSketch is a browser-based diagram editor built from scratch on SVG, with a Canvas minimap and an animated landing page. You create nodes, connect them with curved Bézier edges, pan and zoom, undo and redo, and export to SVG, PNG or JSON. On top of that, it can lay a diagram out automatically, **play the flow**, and run **live widgets**: calculators, scripts, charts, text prompts, displays and any HTML app or web page, each in a sandboxed iframe, passing real values to each other along the edges while you watch them travel, with a **flow timeline** that scrubs back through every value sent and replays it. No diagram or graph library is used. Rendering, hit-testing, pan/zoom math, edge geometry, auto-layout, the dataflow runtime and all animation are hand-written and covered by **546 unit tests and 58 end-to-end tests**.

**Live demo:** [flowsketch-lemon.vercel.app](https://flowsketch-lemon.vercel.app) · [editor](https://flowsketch-lemon.vercel.app/editor) · [how it works](https://flowsketch-lemon.vercel.app/architecture)

[![Watch the 20-second FlowSketch launch video: a template builds itself, the flow plays, and 6 × 7 travels down a wire as 42 and lands as 49.56](docs/launch-video.jpg)](https://flowsketch-lemon.vercel.app/media/flowsketch-launch.mp4)

<sub>20-second launch video, recorded from the real editor ([MP4](https://flowsketch-lemon.vercel.app/media/flowsketch-launch.mp4)). It also plays on the [landing page](https://flowsketch-lemon.vercel.app/#video).</sub>

![The FlowSketch editor showing a sign-up funnel template, the properties panel and the minimap](docs/editor.png)

![Inserting the CI/CD template, which builds itself, then playing the flow](docs/demo.gif)

![Live widgets: 6 × 7 typed into a calculator flows as 42 through a tax script to a display, while a slider feeds a chart and a prompt becomes rendered Markdown](docs/live-data-flow.png)

<details>
<summary>Landing page (dark theme)</summary>

![FlowSketch landing page with a self-drawing hero diagram](docs/landing.png)

</details>

---

## Contents

- [Features](#features)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Getting started](#getting-started)
- [Architecture](#architecture)
- [How to verify](#how-to-verify)
- [Known limitations](#known-limitations)
- [Author](#author) · [License](#license)

## Features

**Canvas**

- Pan with two-finger scroll or the mouse wheel, Space + drag, or middle-mouse drag.
- Zoom with Ctrl/⌘ + wheel, trackpad pinch (including Safari's gesture events) or the toolbar. Zoom is **anchored at the cursor** and clamped to 25%–400%.
- Dot grid that scales with zoom, plus optional 16px snap-to-grid (**G**).
- Toolbar with the zoom %, zoom in/out, 1:1 and fit to content.

**Nodes and edges**

- Double-click empty space to add a node; double-click a node (or press Enter/F2) to rename it inline.
- Four shapes (rectangle, rounded rectangle, ellipse, diamond) and an 8-color palette tested for WCAG contrast.
- Drag from one of a node's four ports to another node. A live preview snaps to the nearest port.
- Edges are cubic Béziers with direction-aware control points and arrowheads. There are no duplicates or self-loops, and a wide invisible hit path makes edges easy to click.

**Selection and editing**

- Click, Shift+click, a live marquee (Shift adds to the selection), Ctrl/⌘+A and Escape.
- Delete, duplicate (24px offset, connecting edges included) and arrow-key nudging (1px, or 10px with Shift).
- Properties panel for shape, fill, size and label, with "mixed" values shown honestly. For edges: reverse direction.
- Undo/redo built on **Immer patches**. A whole drag, layout, import or template insert is **one undo step**.

**Studio**

- **Tidy up (L / Shift+L):** a hand-written layered (Sugiyama-style) auto-layout, animated, and a single undo step.
- **Play the flow (P):** glowing particles travel each edge at constant speed (arc-length parameterization). Nodes pulse as the flow reaches them.
- **Templates (T):** sign-up funnel, CI/CD pipeline and support triage. Inserted templates build themselves onto the canvas.

**Live widgets and data flow (W)**

- Eight widget types: **Calculator**, **Number** (slider), **Text** (prompt), **Script** (your JavaScript), **Display** (numbers, JSON, Markdown, sandboxed HTML: ready for AI output), **Chart**, **Custom app** (paste any HTML/JS) and **Web page** (any https URL).
- An edge between widgets is a **wire**. When a widget emits a value, it travels the wire as a glowing particle carrying the value, and the next widget reacts. Wires stream while live, keep a badge with their last value, and cards glow when data arrives.
- Scripts receive `input` (the latest value) and `inputs` (every wire by name), may `await` (e.g. an AI API call), and run in a Web Worker that is stopped after 1.5 s, so an infinite loop can't freeze the page.
- The **Live data flow** template shows three pipelines: calculator → tax → total, slider → °F → chart, and prompt → reply → rendered Markdown.
- **Flow timeline (H).** Every value a widget sends is recorded (the latest 500). Scrub or step back and the canvas shows that moment: each wire's value then, each widget's output then, and the wire that carried the value glowing. **Replay** sends the recorded values along their wires again, in order and with their real timing (gaps clamped to 0.35–1.1 s), then returns to live. Looking back never touches the live flow. An app inside an iframe can't be rewound, so while you look back each app is dimmed and labelled with its output at that moment.

**Files and persistence**

- Debounced autosave to localStorage, flushed when the page is hidden. Invalid saved data falls back to an empty canvas with a console warning.
- Export a standalone **SVG**, a **2× PNG** or versioned **JSON**. JSON import is validated, with error messages that name the exact problem.

**Everywhere**

- Light and dark themes that follow the OS (no flash on load), a liquid-glass UI, and a reduced-motion mode.
- Keyboard-reachable nodes, screen-reader announcements and visible focus states.
- A Canvas minimap that redraws only when something changes and stays sharp on HiDPI screens.
- 300 nodes drag and pan at **60 fps** (measured; see [Performance](#rendering-and-performance)).
- Its own palette, **Kiln & Lagoon**, instead of the usual indigo-and-violet: warm paper and charcoal grounds, **Ember** (fired-clay vermilion) for actions and selection, **Lagoon** (deep teal) for anything carrying data, plus Saffron, Moss and Plum. Tokens live in [`src/index.css`](src/index.css), and [`palette.test.ts`](src/model/palette.test.ts) checks WCAG contrast for every node colour on both themes.

## Keyboard shortcuts

"Mod" is ⌘ on macOS and Ctrl elsewhere. Press **?** in the editor for this list.

| Action                                | Keys                                  |
| ------------------------------------- | ------------------------------------- |
| Pan                                   | Space + drag · middle-drag · scroll   |
| Zoom at cursor                        | Mod + scroll · pinch                  |
| Toggle snap to grid                   | G                                     |
| Tidy up (left → right / top → bottom) | L / Shift + L                         |
| Play or stop the flow                 | P                                     |
| Show or hide the flow timeline        | H                                     |
| Insert a template                     | T                                     |
| Add a live widget                     | W                                     |
| Add a node                            | Double-click the canvas               |
| Rename a node                         | Double-click it · Enter · F2          |
| Connect                               | Drag from a port to another node      |
| Move the selection                    | Arrow keys (Shift = 10px)             |
| Duplicate                             | Mod + D                               |
| Delete                                | Delete · Backspace                    |
| Select · add/remove                   | Click · Shift + click                 |
| Select an area                        | Drag on empty space                   |
| Select all · clear                    | Mod + A · Esc                         |
| Undo · redo                           | Mod + Z · Mod + Shift + Z or Ctrl + Y |
| Show shortcuts                        | ?                                     |

Shortcuts never fire while you're typing in a field or editing a label, or while a dialog is open.

## Getting started

Requires Node.js 22 or newer. CI uses the version in [`.nvmrc`](.nvmrc).

```bash
npm install
npm run dev          # http://localhost:5173 (landing) and /editor
```

| Command             | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `npm run dev`       | Start the dev server                                                 |
| `npm run build`     | Typecheck and build to `dist/`                                       |
| `npm run preview`   | Serve the production build                                           |
| `npm run lint`      | Type-aware ESLint, zero warnings allowed                             |
| `npm run typecheck` | TypeScript project build, no emit                                    |
| `npm test`          | Unit tests (Vitest + React Testing Library)                          |
| `npm run test:e2e`  | End-to-end tests (Playwright, Chromium) against the production build |
| `npm run check`     | Lint, format check, typecheck, unit tests and build                  |

First-time e2e setup: `npx playwright install chromium`.

**Stack:** Vite · React 19 · TypeScript (strict, `noUncheckedIndexedAccess`) · React Router · Tailwind CSS v4 · Framer Motion (landing page only) · Zustand + Immer · Zod · Vitest + RTL · Playwright · ESLint + Prettier · GitHub Actions. Deployed as a static Vite app on Vercel.

## Architecture

> For an illustrated, chapter-by-chapter walkthrough (with animated diagrams of how values travel between widget iframes), open **[/architecture](https://flowsketch-lemon.vercel.app/architecture)** (or `/architecture` locally), or click the book icon in the editor toolbar. The summary below is the reference version.

```mermaid
flowchart LR
  subgraph Pure["Pure TypeScript (no React)"]
    G[geometry/<br/>transforms · zoom · Bézier ·<br/>arc length · bounds · minimap]
    M[model/<br/>types · palette · hit testing ·<br/>shape geometry]
    L[layout/<br/>layered auto-layout]
    P[persistence/<br/>Zod schema · storage · autosave]
    X[export/<br/>SVG · PNG · JSON]
  end
  subgraph State["Zustand stores"]
    D[(document<br/>undoable)]
    V[(viewport)]
    U[(UI: selection,<br/>gestures, dialogs)]
  end
  subgraph Views["React"]
    C[Canvas · NodeView · EdgeView]
    T[Toolbar · Panel · Minimap · Studio]
    LP[Landing page]
  end
  G --> M --> D
  L --> D
  P <--> D
  D --> X
  D & V & U --> C & T
  G & L --> LP
```

```
src/
  geometry/     pure math: transforms, zoom, Bézier, arc length, bounds, minimap, snap
  model/        diagram types, palette, document helpers, hit testing, shape geometry
  layout/       layered auto-layout
  store/        Zustand stores: document (undo/redo), viewport, UI
  persistence/  Zod schema, localStorage, autosave, startup restore
  export/       standalone SVG, PNG rasterization, JSON, downloads
  editor/       canvas, gestures, commands, shortcuts, toolbar, panel, minimap, studio
  templates/    template graphs and insertion
  landing/      landing page
e2e/            Playwright specs
```

### Coordinate systems

There are two spaces. **World** coordinates are where nodes live (units are px at 100%). **Screen** coordinates are CSS pixels relative to the canvas element. The viewport is three numbers:

```
screen = world × zoom + (x, y)        world = (screen − (x, y)) / zoom
```

All diagram content sits inside a single `<g transform="translate(x y) scale(zoom)">`, so panning and zooming change one attribute.

**Zoom at a point.** To keep the world point under the cursor fixed, take the world point under the anchor `a`, `w = (a − o) / z`, and solve `a = w·z′ + o′`, which gives `o′ = a − w·z′`. An e2e test checks the anchor stays fixed within 1px in a real browser.

The **dot grid** is one `<rect>` filled with an SVG `<pattern>` whose tile size is `16 × zoom` and whose origin is the viewport offset. That keeps the dots exactly on the snap grid at any pan or zoom.

### State shape

```ts
interface DiagramDoc {
  // undoable, autosaved, exported as JSON
  version: 1;
  nodes: Record<Id, DiagramNode>; // { id, x, y, width, height, label, shape, fill }
  nodeOrder: Id[]; // paint order: later ids draw on top
  edges: Record<Id, DiagramEdge>; // { id, source, sourcePort, target, targetPort }
}
```

Nodes and edges are **records keyed by id** rather than arrays. With Immer, changing one node creates a new object for _that node only_, and every other node keeps its identity (structural sharing). Viewport and UI state (selection, gestures, dialogs) live in **separate stores**, so panning never notifies document subscribers and never enters undo history.

### Undo/redo with Immer patches

Every edit goes through one `change()` helper that calls `produceWithPatches` and pushes `{ patches, inversePatches }` onto the undo stack (capped at 200 steps). Undo applies the inverse patches; redo reapplies the forward ones. Patches are small, and applying them leaves unchanged nodes as the same objects.

**Gestures as transactions.** A drag fires a pointermove every frame, and each move should _not_ become its own undo step.

1. `beginTransaction()` snapshots the document. During the gesture, edits use plain `produce` and **generate no patches**.
2. `commitTransaction()` diffs the snapshot against the final document **by reference**. Thanks to structural sharing, an untouched node costs a single `===` check, with a shallow comparison for nodes that moved away and back.
3. The difference goes through `produceWithPatches` **once**.

The result is one history entry whose size depends on how many nodes changed, not how many events fired: a 500-move drag produces a single patch. `cancelTransaction()` (Escape or `pointercancel`) restores the snapshot. Tidy up and template insertion use the same mechanism.

### Rendering and performance

- **`NodeLayer`** subscribes only to `nodeOrder`. Each memoized **`NodeView`** subscribes to its own node record and a boolean "am I selected", so dragging one node re-renders only that node.
- **`EdgeView`** subscribes to its edge and its two endpoint nodes, so only edges attached to a moving node re-render.
- **Gesture handlers** read stores with `getState()` instead of subscribing, so pointermove events never cause renders on their own. **Pointer capture** keeps drags working outside the canvas.
- **Hovering costs nothing.** Ports show and hide with CSS (`group-hover`, plus a `data-connecting` attribute on the canvas), with no React state per hover.
- **The minimap** redraws in `requestAnimationFrame` only when the document, viewport, selection or theme changes, with no idle loop. Its backing store is sized by `devicePixelRatio`, and it re-arms on DPR changes.
- **Measured** on a 300-node, 285-edge diagram:
  - A unit test counts real `NodeShape` renders. Dragging one node for 20 moves renders only that node (at most 21 times), and 40 pan/zoom events render **zero** nodes.
  - An e2e test uses a `MutationObserver`. A drag changes exactly **1 node and its 2 edges**, and pan/zoom changes **none**.
  - Frame time at p95 is **16.8 ms for dragging and 16.7 ms for pan/zoom** (60 fps) on a laptop. CI asserts a looser 100 ms so slower machines don't flake.
- **Bundle splitting:** Framer Motion is only in the landing chunk. The editor chunk is about 16 kB gzipped.

### Hand-written algorithms

| Problem                      | Approach                                                                                                                                                                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Edge shape                   | Control points sit along each port's outward direction, offset by half the endpoint distance (clamped to 40–160px), so edges leave and enter nodes perpendicular to their sides.                                                            |
| Exact edge bounds            | Solve the derivative's quadratic per axis to find the curve's extremes. Export viewBoxes and fit-to-content include edges that bulge past nodes.                                                                                            |
| Port and marquee hit testing | Geometry on world coordinates, not `elementFromPoint`: O(nodes × 4), testable without a browser, and unaffected by whatever is drawn on top.                                                                                                |
| Auto-layout                  | DFS cycle removal → longest-path layering (Kahn's algorithm) → barycenter crossing reduction (stable, with a tie-break that keeps loop-backs clear of sibling nodes) → coordinates from real node sizes, anchored to the previous position. |
| Constant-speed particles     | A cubic's `t` isn't proportional to distance. A cumulative arc-length table plus binary search maps distance to `t`.                                                                                                                        |
| Flow schedule                | Dijkstra-style arrival times with edge durations proportional to arc length. Cycle-safe, and starts from the roots of the selected subgraph.                                                                                                |
| PNG export                   | Render the standalone SVG onto an offscreen canvas at 2×, scaling down only when a side would exceed 8192px.                                                                                                                                |

### Live widgets and the dataflow runtime

Widget nodes are ordinary nodes with an optional `widget` spec, rendered as cards inside the SVG through `<foreignObject>`. That means pan, zoom, drag, ports, the marquee and undo all work on them unchanged.

- **Runtime** (`widgets/runtime.ts`, pure and unit-tested): an edge from an emitting widget to an accepting one is a wire. When a widget emits, the value is validated, stored as that widget's output and delivered to each wired widget as `(input, inputs)`, and each delivery records a _pulse_ that the canvas animates. Connecting a wire re-delivers immediately. Identical outputs don't re-propagate, so echo loops settle, and a widget emitting more than 100 values a second is paused with an explanation.
- **Iframes:** built-in apps are `srcdoc` documents with `sandbox="allow-scripts"` (an opaque origin, with no access to the editor) and a strict Content Security Policy (no network, no eval). The calculator uses a hand-written recursive-descent parser. Custom apps may also use https resources. Web pages keep their own origin, and FlowSketch's own origin is refused, because a same-origin page inside the sandbox could remove the sandbox.
- **Trust:** a message is accepted only if its `event.source` is that widget's own frame (and, for a web page, its `event.origin` is that page's origin), it validates against the protocol, and its value is plain JSON of at most 256 kB. An e2e test checks that a foreign iframe's well-formed message is ignored.
- **Flow timeline** (`widgets/timeline.ts`, pure and unit-tested): every accepted emit also appends an event `{ seq, at, source, label, value, wires }`, capped at 500. The timeline's cursor is an event's `seq` rather than its index, so it stays on the same value as old events drop off the cap. A widget's output at the cursor is rebuilt by folding events up to it, memoised so every wire and card reading it shares one map. Replay runs on an injected clock and timer, which lets tests drive it deterministically.
- **Scripts:** each run uses a fresh Web Worker with a 1.5 s limit and is cancelled when newer input arrives. The code is the body of an async function of `(input, inputs)`.
- **Interaction:** an unselected widget has a transparent shield, so clicks select or drag it and the wheel pans. Once it's selected, you use the app. During any drag, pan or connect gesture, iframes stop receiving pointer events.
- **Schema:** widgets arrived with format **version 2**. Older files run through a migration chain (`v1 → v2`) before validation, so diagrams saved by earlier releases still open.

**Widget protocol.** Any page, including one you host yourself, can join a flow by posting messages to its parent window:

```js
// From the widget to FlowSketch: send a value along this widget's wires.
parent.postMessage({ protocol: 'flowsketch-widget', version: 1, type: 'output', value: 42 }, '*');
parent.postMessage({ protocol: 'flowsketch-widget', version: 1, type: 'ready' }, '*'); // ready for input

// From FlowSketch to the widget:
// { protocol: 'flowsketch-widget', version: 1, type: 'input', value, inputs }
// { protocol: 'flowsketch-widget', version: 1, type: 'theme', theme: 'light' | 'dark' }
```

Built-in and custom apps get this as an SDK: `flowsketch.emit(value)`, `flowsketch.onInput((value, inputs) => …)`, `flowsketch.input` and `flowsketch.inputs`.

**What can't be done, by design:** the browser's same-origin policy doesn't let any page read values out of a third-party site it embeds (for example, someone else's online calculator), and many sites refuse to be framed at all. Such pages can be displayed, but only pages that speak the protocol can send values.

### Persistence and validation

Autosave, JSON export and JSON import all use the **same versioned `DiagramDoc`**, validated by the same Zod parser. Beyond field types, it checks that ids match their keys, `nodeOrder` lists every node exactly once, and edges join two different existing nodes without duplicates. A type-level assertion fails `tsc` if the schema and the TypeScript type drift apart. Restoring happens once in `main.tsx`, before the first render.

### Accessibility

- **Keyboard access:** nodes are Tab stops (`role="button"`, in paint order) with a `:focus-visible` ring. Arrow keys, Enter, F2 and Delete work on the selection.
- **Screen readers:** a polite live region announces selection changes. The canvas is a labeled `group` (not `img`, whose children would be hidden from assistive tech) and has a usage description.
- **Dialogs:** native `<dialog>` with `showModal()` provides the focus trap, Escape handling and an inert page behind it.
- **Contrast:** label text on every fill is at least 4.5:1, and outlines and selection at least 3:1 on both themes. Tests enforce both.
- **Reduced motion and transparency:** honored throughout (`prefers-reduced-motion`, `prefers-reduced-transparency`).

### Tradeoffs

- **SVG over Canvas for the diagram.** SVG gives free hit-testing on shapes, crisp text, accessibility and trivial export, at the cost of DOM size for very large diagrams. Canvas is used where those benefits don't matter: the minimap.
- **Records keyed by id plus `nodeOrder`, instead of an array.** This gives O(1) lookups and structural sharing. Paint order is kept separately.
- **Patches over snapshots.** Smaller history, and undo leaves unchanged nodes as the same objects. The cost is that undo/redo is paused mid-gesture, since the stacks describe committed documents.
- **The exporter builds a string instead of rendering React components to markup.** Live components carry classes, handlers and selection state; a standalone file needs presentation attributes only.

### CI and deployment

GitHub Actions runs lint, format check, typecheck, unit tests and build, then Playwright inside Microsoft's container (browsers preinstalled) against the production build. `vercel.json` rewrites every path to `index.html`, so deep links like `/editor` survive a refresh. It also sets immutable caching for hashed assets and basic security headers.

## How to verify

Run `npm run dev` and open http://localhost:5173.

1. **Landing page.** Load `/`. The hero diagram builds itself, particles start flowing, then **Open editor** appears. Scroll down: feature cards reveal, and _How it works_ scrubs with scroll (nodes, then edges, then a particle). Narrow the window below 640px: the hero switches to a top-to-bottom layout.
2. **Create a node.** In `/editor`, double-click empty space. A "New node" appears centered on the pointer, selected.
3. **Drag.** Drag the node, including off the window and back; it keeps following. Press **Esc** mid-drag and it returns to where it started. After a normal drag, one **Mod+Z** puts it back.
4. **Pan and zoom.** Scroll or two-finger scroll to pan. Hold **Space** and drag to pan. **Mod + scroll** over a node's corner: that corner stays under the cursor, and the toolbar % updates. The −/+ buttons stop at 25% and 400%; **1:1** returns to 100%; **Fit to content** frames everything.
5. **Snap.** Press **G**. The snap button lights up, and drags and new nodes land on grid dots.
6. **Connect.** Hover a node to see its ports, then drag from one to another node. A dashed preview snaps to the target port, and releasing creates one edge with an arrowhead. Doing it again creates no duplicate, and releasing on empty space creates nothing.
7. **Select.** Drag on empty space to draw a marquee and select every node it touches. Shift+click toggles a node; **Mod+A** selects all; **Esc** clears.
8. **Keyboard edits.** With nodes selected: arrows nudge 1px (Shift = 10px), **Mod+D** duplicates 24px down-right with connecting edges, and **Delete** removes them with their edges. **Mod+Z** / **Mod+Shift+Z** undo and redo.
9. **Rename.** Double-click a node and type `g`, Backspace and `?`: only the label changes, and no shortcuts fire. **Enter** saves; **Esc** cancels.
10. **Properties.** Select a node and change its shape, fill and size in the panel. Each change is one undo step. Select two different nodes to see "(mixed)". Select an edge and click **Reverse direction**.
11. **Templates, layout and playback.** Press **T** and choose _CI/CD pipeline_: it builds itself and is framed clear of the panels. Press **Esc**, then **P**: particles flow from "Push to main" through the checks. Scramble some nodes and press **L**: they glide into layers, and one **Mod+Z** restores them.
12. **Autosave.** Reload immediately after an edit: everything comes back. In DevTools, run `localStorage.setItem('flowsketch:diagram','{"version":1,"nodes":"x"}')` and reload: you get an empty canvas and one `[FlowSketch]` warning.
13. **Export and import.** Use **Export → SVG** (opens in any browser, tightly framed), **PNG (2×)** and **JSON**. Clear the canvas, then **Import JSON** the exported file to restore it; **Mod+Z** undoes the import. Importing a non-JSON file shows a red notice naming the file and the problem.
14. **Minimap.** Click or drag on the bottom-right minimap to move the view. It's sharp on retina screens.
15. **Theme and accessibility.** Toggle the moon/sun icon, then reload: no flash of the wrong theme. **Tab** reaches nodes (dashed focus ring); **Enter** renames; **?** opens the shortcuts dialog. Turn on reduced motion: animations become still.
16. **Live widgets.** Press **T** and choose _Live data flow_. Click the calculator to select it, then type **6 × 7 =** in it. A glowing **42** travels to "Add 18% tax", then **49.56** travels on to "Total with tax", and each wire keeps a badge of the value. Select the temperature widget and drag its slider: values stream into the chart. Edit the prompt, and the reply re-renders as Markdown a moment later.
17. **Flow timeline.** After step 16, press **H** (or the clock icon in the left rail). Click **Previous value** twice: the bar reads "Calculator sent 42 along 1 wire", the calculator glows, its wire carries a highlighted **42**, the tax script's output reads "none yet", and every app is dimmed. Drag the scrubber to move through time. Click **Back to live** and 49.56 is back. Press **Replay**: the values travel the wires again in order, then the bar returns to live.
18. **Widget safety.** Press **W** and add a **Script**. Set its code to `while (true) {}` and Apply: after 1.5 s the card says it was stopped, and the editor stays responsive throughout. Add a **Web page** and set its URL to FlowSketch's own address: it's refused.
19. **Deep link.** Run `npm run build && npm run preview`, open `/editor` and refresh. The editor still loads.
20. **Navigation and guide.** In the editor, **Home** returns to the landing page and the book icon opens _How FlowSketch works_. In the guide, click a chapter in the side list: it scrolls there and highlights it. Open `/architecture#scripts` directly: it lands on that chapter.
21. **Visible controls.** Every action has a button: **Add node** in the left rail, **Undo**/**Redo** in the toolbar (greyed out when there's nothing to undo or redo), and **Clear canvas** (trash icon), which asks first, names how many nodes and connections it removes, and can be undone. On a phone the toolbar and studio tools stack at the top so the properties sheet never covers them.

Automated checks:

```bash
npm run check        # lint, format, typecheck, 524 unit tests, build
npm run test:e2e     # 54 Playwright tests, including the 300-node check and real-iframe widget flows
```

## Known limitations

- **One diagram per browser.** It lives in localStorage; there are no accounts, sync or collaboration.
- **Long edges** that span several layers aren't routed around nodes in between: the layout uses no dummy nodes, so such an edge can pass behind a node.
- **Long labels** don't wrap; they overflow the node.
- **Touch screens:** single-finger dragging works, but two-finger touch panning isn't implemented.
- **Safari pinch-zoom** is handled through WebKit gesture events, but e2e tests run in Chromium only.
- **Arrow-key nudges** are one undo step each; holding an arrow key creates many steps.
- **No Content Security Policy yet.** The inline no-flash theme script would need a hash kept in sync.
- **Zod is in the main chunk**, because the saved diagram is validated at startup. It could be split out by deferring validation.
- **The minimap is hidden below 640px.**
- **Widgets can't read third-party pages.** Embedded sites send values only if they speak the widget protocol (see above), and sites that forbid framing stay blank.
- **Widget values aren't saved.** On reload, inputs re-emit their starting values and the pipeline recomputes, but a calculator's last result isn't restored.
- **Safari and `<foreignObject>`:** widget cards are tested in Chromium. Safari renders them, but has had transform bugs with HTML inside SVG in the past.

## Author

Built by Nishant Prabhat · [GitHub](https://github.com/devforDuniya) · [Portfolio](https://nishant-portfolio-one.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/nishant-prabhat-b2383421b/)

## License

[MIT](./LICENSE)
