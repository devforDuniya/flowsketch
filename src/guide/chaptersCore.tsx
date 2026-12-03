import { Arrow, Box, Code, Diagram, KeyIdea, Note } from './primitives';

/* 1 ─────────────────────────────────────────────────────────────── */

export function BigPicture() {
  const rows = [
    {
      y: 34,
      label: 'Views (React)',
      tone: 'sky' as const,
      items: [
        ['Landing page', 'framer-motion'],
        ['Editor canvas', 'SVG'],
        ['Toolbar & panels', 'glass UI'],
        ['Widgets', 'sandboxed iframes'],
      ],
    },
    {
      y: 144,
      label: 'State (Zustand stores)',
      tone: 'indigo' as const,
      items: [
        ['Document', 'undoable'],
        ['Viewport', 'pan & zoom'],
        ['UI', 'selection, gestures'],
        ['Widget runtime', 'values on wires'],
      ],
    },
    {
      y: 254,
      label: 'Pure logic (no React)',
      tone: 'emerald' as const,
      items: [
        ['Geometry', 'zoom, Bézier, bounds'],
        ['Layout', 'layered graph'],
        ['Persistence', 'schema, autosave'],
        ['Export', 'SVG, PNG, JSON'],
      ],
    },
    {
      y: 364,
      label: 'Browser platform',
      tone: 'slate' as const,
      items: [
        ['SVG & Canvas', 'rendering'],
        ['localStorage', 'saving'],
        ['iframes', 'postMessage'],
        ['Web Workers', 'scripts'],
      ],
    },
  ];
  return (
    <>
      <p>
        FlowSketch is a single-page app with no backend. It's organised in layers: React views at
        the top, a few small Zustand stores in the middle, and plain TypeScript modules underneath
        that do the real work (geometry, layout, validation, export) without knowing React exists.
        That bottom layer is where most of the tests live, because pure functions are easy to test
        exhaustively.
      </p>
      <Diagram
        viewBox="0 0 780 440"
        label="Four layers. Views (landing page, editor canvas, toolbar and panels, widgets) read and update state stores (document, viewport, UI, widget runtime), which call pure logic modules (geometry, layout, persistence, export), which use browser features (SVG and Canvas, localStorage, iframes with postMessage, Web Workers)."
        caption="Data flows down as actions and back up as subscriptions."
      >
        {rows.map((row) => (
          <g key={row.label}>
            <Note x={20} y={row.y - 14} anchor="start">
              {row.label.toUpperCase()}
            </Note>
            {row.items.map(([title, sub], i) => (
              <Box
                key={title}
                x={20 + i * 190}
                y={row.y}
                w={170}
                h={56}
                title={title ?? ''}
                sub={sub}
                tone={row.tone}
              />
            ))}
          </g>
        ))}
        {[0, 1, 2, 3].map((i) =>
          [90, 200, 310].map((y, level) => (
            <Arrow
              key={`${i}-${y}`}
              d={`M ${105 + i * 190} ${y} V ${y + 40}`}
              flow
              delay={level * 0.6 + i * 0.2}
              duration={1.8}
            />
          )),
        )}
      </Diagram>
      <KeyIdea>
        Keep the hard parts pure. Pan/zoom math, Bézier curves, auto-layout and the dataflow engine
        are plain functions over plain data, so they're tested without a browser, and React only
        decides what to draw.
      </KeyIdea>
    </>
  );
}

/* 2 ─────────────────────────────────────────────────────────────── */

export function Coordinates() {
  return (
    <>
      <p>
        Nodes live in <strong>world</strong> coordinates: an endless plane where a node at{' '}
        <code>(400, 200)</code> stays there forever. Your mouse lives in <strong>screen</strong>{' '}
        coordinates: pixels from the canvas's top-left. The viewport is just three numbers (an
        offset and a zoom) that convert between the two.
      </p>
      <Diagram
        viewBox="0 0 780 300"
        label="On the left, the world plane with two nodes and a dashed rectangle marking the part currently visible. An arrow labelled 'screen = world × zoom + offset' leads to the right panel, the screen, which shows that visible part enlarged."
      >
        <Note x={180} y={18}>
          WORLD (where nodes live)
        </Note>
        <rect
          x={20}
          y={34}
          width={320}
          height={240}
          rx={16}
          className="fill-slate-50 stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-600"
          strokeWidth={1.5}
        />
        {Array.from({ length: 8 }, (_, i) => (
          <line
            key={`v${i}`}
            x1={20 + (i + 1) * 40}
            y1={34}
            x2={20 + (i + 1) * 40}
            y2={274}
            className="stroke-slate-200 dark:stroke-slate-800"
          />
        ))}
        <Box x={60} y={80} w={90} h={40} title="Start" tone="sky" />
        <Box x={200} y={170} w={90} h={40} title="Ship" tone="emerald" />
        <rect
          x={170}
          y={150}
          width={150}
          height={100}
          rx={8}
          fill="none"
          strokeDasharray="6 5"
          strokeWidth={2}
          className="stroke-indigo-500"
        />
        <Arrow
          d="M 330 200 C 380 200, 390 140, 440 140"
          flow
          label="screen = world × zoom + offset"
          labelAt={{ x: 400, y: 112 }}
        />
        <Note x={600} y={18}>
          SCREEN (what you see)
        </Note>
        <rect
          x={450}
          y={34}
          width={310}
          height={210}
          rx={16}
          className="fill-white stroke-indigo-400 dark:fill-slate-950 dark:stroke-indigo-400/70"
          strokeWidth={2}
        />
        <Box x={540} y={110} w={180} h={80} title="Ship" sub="same node, zoom × 2" tone="emerald" />
      </Diagram>
      <Code title="geometry/zoom.ts: keep the point under the cursor fixed while zooming">{`
// The world point under the cursor (anchor) before zooming:
const world = { x: (anchor.x - viewport.x) / viewport.zoom, y: (anchor.y - viewport.y) / viewport.zoom };
// Solve anchor = world × nextZoom + nextOffset for the new offset:
return { zoom: nextZoom, x: anchor.x - world.x * nextZoom, y: anchor.y - world.y * nextZoom };
`}</Code>
      <p>
        Everything inside the canvas sits in one SVG group with{' '}
        <code>transform="translate(x y) scale(zoom)"</code>, so panning and zooming change a single
        attribute. The dot grid is an SVG pattern whose tile is <code>16 × zoom</code> pixels,
        offset by the pan, so its dots always sit exactly on the snap grid.
      </p>
    </>
  );
}

/* 3 ─────────────────────────────────────────────────────────────── */

export function StateShape() {
  return (
    <>
      <p>
        The whole diagram is one plain object. Nodes and edges are stored by id (not in arrays), and
        a separate <code>nodeOrder</code> keeps the drawing order. That shape is what makes
        everything else cheap.
      </p>
      <Code title="model/types.ts">{`
interface DiagramDoc {
  version: 2;                          // bumped when widgets arrived; older files are migrated
  nodes: Record<Id, DiagramNode>;      // { id, x, y, width, height, label, shape, fill, widget? }
  nodeOrder: Id[];                     // paint order: later ids draw on top
  edges: Record<Id, DiagramEdge>;      // { id, source, sourcePort, target, targetPort }
}
`}</Code>
      <Diagram
        viewBox="0 0 780 300"
        label="Structural sharing. Before a move, document version 1 points to nodes A, B and C. After moving B, document version 2 points to A and C (the very same objects) and to a new B. Only the changed node is new."
        caption="Moving B creates a new B, a new nodes map and a new document. A and C are shared, untouched."
      >
        <Box x={110} y={20} w={170} h={46} title="document v1" tone="slate" />
        <Box x={500} y={20} w={170} h={46} title="document v2" sub="after moving B" tone="indigo" />
        <Box x={110} y={110} w={170} h={46} title="nodes v1" tone="slate" />
        <Box x={500} y={110} w={170} h={46} title="nodes v2" tone="indigo" />
        <Arrow d="M 195 66 V 108" />
        <Arrow d="M 585 66 V 108" />
        <Box x={60} y={230} w={110} h={46} title="A" tone="emerald" />
        <Box x={235} y={230} w={110} h={46} title="B" tone="slate" />
        <Box x={435} y={230} w={110} h={46} title="B′" sub="new object" tone="amber" />
        <Box x={610} y={230} w={110} h={46} title="C" tone="emerald" />
        <Arrow d="M 160 156 C 140 190, 120 200, 115 228" />
        <Arrow d="M 195 156 V 228" />
        <Arrow d="M 240 156 C 400 200, 600 190, 655 228" />
        <Arrow d="M 540 156 C 400 190, 200 190, 125 228" dashed />
        <Arrow d="M 585 156 C 560 190, 500 200, 490 228" flow />
        <Arrow d="M 630 156 C 650 190, 660 200, 665 228" dashed />
      </Diagram>
      <KeyIdea>
        Because untouched nodes keep their identity, any component can ask "did <em>my</em> node
        change?" with a single <code>===</code>. That one property powers undo, autosave diffing and
        the 60&nbsp;fps rendering.
      </KeyIdea>
    </>
  );
}

/* 4 ─────────────────────────────────────────────────────────────── */

export function Undo() {
  const ticks = Array.from({ length: 14 }, (_, i) => i);
  return (
    <>
      <p>
        Every edit goes through one helper that uses Immer's <code>produceWithPatches</code>: it
        records the forward patches (what changed) and the inverse patches (how to change it back).
        Undo applies the inverse; redo applies the forward ones. Patches are tiny compared to saving
        whole copies of the diagram.
      </p>
      <p>
        A drag fires a pointer event every frame, but it should be <em>one</em> undo step. So
        gestures run as a <strong>transaction</strong>: edits during the drag skip patch generation
        entirely, and when you let go the starting snapshot is compared with the end result once.
      </p>
      <Diagram
        viewBox="0 0 780 230"
        label="A drag: fourteen pointer move events happen between pointer down and pointer up, inside one transaction. When the pointer is released they collapse into a single history entry holding forward and inverse patches, which Undo applies."
      >
        <Note x={20} y={30} anchor="start">
          pointerdown
        </Note>
        <Note x={600} y={30} anchor="end">
          pointerup
        </Note>
        <rect
          x={20}
          y={48}
          width={580}
          height={44}
          rx={22}
          className="fill-indigo-50 stroke-indigo-300 dark:fill-indigo-500/10 dark:stroke-indigo-500/50"
          strokeWidth={1.5}
        />
        {ticks.map((i) => (
          <circle
            key={i}
            cx={50 + i * 38}
            cy={70}
            r={6}
            className="fill-indigo-400 dark:fill-indigo-400/80"
          />
        ))}
        <Note x={310} y={110}>
          14 × pointermove → setNodePositions (no patches recorded)
        </Note>
        <Arrow d="M 600 70 C 640 70, 650 140, 630 168" flow />
        <Box
          x={430}
          y={170}
          w={330}
          h={50}
          title="1 history entry"
          sub="patches + inversePatches (net change only)"
          tone="amber"
        />
        <Box
          x={20}
          y={170}
          w={250}
          h={50}
          title="Ctrl/⌘ + Z"
          sub="apply inversePatches"
          tone="slate"
        />
        <Arrow d="M 428 195 H 272" flow delay={1.2} />
      </Diagram>
      <Code title="store/history.ts (simplified): diff by reference, once, at the end of a gesture">{`
export function diffDocuments(base: DiagramDoc, next: DiagramDoc) {
  const [, patches, inversePatches] = produceWithPatches(base, (draft) => {
    for (const [id, node] of Object.entries(next.nodes)) {
      // Untouched nodes are the same object: one === and we move on.
      if (base.nodes[id] !== node && !shallowEqual(base.nodes[id], node)) draft.nodes[id] = node;
    }
    // …removed nodes, edges and nodeOrder are handled the same way
  });
  return patches.length > 0 ? { patches, inversePatches } : null;
}
`}</Code>
      <p>
        Escape (or the OS cancelling the pointer) restores the starting snapshot instead.
        Auto-layout, template insertion and JSON import all reuse the same mechanism, so each of
        them is a single undo step too.
      </p>
    </>
  );
}

/* 5 ─────────────────────────────────────────────────────────────── */

export function Performance() {
  const grid = Array.from({ length: 12 }, (_, i) => i);
  return (
    <>
      <p>
        With 300 nodes on screen, re-rendering everything on every pointer move would drop frames.
        Instead, each node component subscribes to <em>its own</em> record. When one node moves,
        only that node and the edges attached to it re-render; everything else is skipped because
        its data is literally the same object as before.
      </p>
      <Diagram
        viewBox="0 0 780 250"
        label="Twelve nodes in a grid. While one node is dragged, only that node and its two connected edges re-render; the other eleven are untouched. Panning re-renders none of them, because it changes one transform attribute."
      >
        {grid.map((i) => {
          const x = 40 + (i % 6) * 120;
          const y = 40 + Math.floor(i / 6) * 110;
          const active = i === 8;
          return (
            <Box
              key={i}
              x={x}
              y={y}
              w={90}
              h={44}
              title={active ? 'dragging' : `node ${i + 1}`}
              tone={active ? 'amber' : 'slate'}
            />
          );
        })}
        <Arrow d="M 250 172 H 278" flow />
        <Arrow d="M 370 172 H 398" flow delay={0.6} />
        <Note x={390} y={232}>
          re-rendered: 1 node + 2 edges · skipped: everything else · panning: 0 nodes
        </Note>
      </Diagram>
      <ul>
        <li>
          <strong>Panning and zooming</strong> change one transform on one SVG group; the node layer
          is memoised and isn't touched.
        </li>
        <li>
          <strong>Drag handlers</strong> read the stores directly (<code>getState()</code>) instead
          of subscribing, so a pointer move never re-renders React on its own.
        </li>
        <li>
          <strong>Hover effects</strong> (showing ports) are pure CSS, with no React state per node.
        </li>
        <li>
          <strong>Measured</strong> on 300 nodes and 285 edges in Chromium: a drag changes exactly 1
          node and 2 edges in the DOM, and the 95th-percentile frame takes 16.8&nbsp;ms, a steady
          60&nbsp;fps.
        </li>
      </ul>
    </>
  );
}

/* 6 ─────────────────────────────────────────────────────────────── */

export function Curves() {
  return (
    <>
      <p>
        Each node has four ports, the midpoints of its sides, which lie on the outline of every
        shape (rectangle, ellipse, diamond). An edge is a cubic Bézier: it leaves its port in the
        direction the port faces and arrives at the target the same way, which is why edges always
        meet nodes cleanly.
      </p>
      <Diagram
        viewBox="0 0 780 260"
        label="Anatomy of an edge. A curve leaves the right port of node A, with a dashed handle pointing right to control point c1, and arrives at the left port of node B, with a dashed handle pointing left from control point c2. The handle length is half the distance between the ports, clamped between 40 and 160 pixels."
      >
        <Box x={40} y={80} w={150} h={70} title="A" tone="sky" />
        <Box x={590} y={130} w={150} h={70} title="B" tone="emerald" />
        <circle cx={190} cy={115} r={6} className="fill-white stroke-indigo-500" strokeWidth={2} />
        <circle cx={590} cy={165} r={6} className="fill-white stroke-indigo-500" strokeWidth={2} />
        <line
          x1={190}
          y1={115}
          x2={330}
          y2={115}
          strokeDasharray="5 5"
          className="stroke-indigo-300"
          strokeWidth={1.5}
        />
        <line
          x1={590}
          y1={165}
          x2={450}
          y2={165}
          strokeDasharray="5 5"
          className="stroke-indigo-300"
          strokeWidth={1.5}
        />
        <circle cx={330} cy={115} r={5} className="fill-indigo-500" />
        <circle cx={450} cy={165} r={5} className="fill-indigo-500" />
        <Arrow d="M 190 115 C 330 115, 450 165, 588 165" flow />
        <Note x={330} y={96}>
          c1 = start + direction × offset
        </Note>
        <Note x={450} y={186}>
          c2 = end + direction × offset
        </Note>
        <Note x={390} y={236}>
          offset = clamp(distance ÷ 2, 40, 160)
        </Note>
      </Diagram>
      <p>
        <strong>Hit-testing is geometry, not the DOM.</strong> When you drag a connection, the app
        finds the nearest port within 18 screen pixels by measuring distances in world space,
        skipping the node you started from. The marquee checks which node rectangles overlap it.
        Both are pure, testable functions.
      </p>
      <p>
        <strong>Constant speed along curves.</strong> The Bézier parameter <code>t</code> isn't
        proportional to distance, so particles moved by <code>t</code> would rush and crawl.
        FlowSketch samples the curve into a table of cumulative lengths, then binary-searches it to
        turn "how far along" into <code>t</code>.
      </p>
      <Code title="geometry/arcLength.ts (simplified)">{`
// lengths[i] = length of the curve from t = 0 to t = i / samples
const t = tAtDistance(table, fraction * table.total);   // binary search + interpolation
return pointOnCurve(curve, t);                           // same speed everywhere on the curve
`}</Code>
    </>
  );
}
