import { Arrow, Box, Code, Diagram, KeyIdea, Note } from './primitives';

/* 7 ─────────────────────────────────────────────────────────────── */

export function Layout() {
  const panel = (x: number, title: string) => (
    <g>
      <rect
        x={x}
        y={30}
        width={170}
        height={190}
        rx={14}
        className="fill-slate-50 stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700"
        strokeWidth={1.5}
      />
      <text
        x={x + 85}
        y={14}
        textAnchor="middle"
        className="fill-slate-600 text-[12px] font-semibold dark:fill-slate-300"
      >
        {title}
      </text>
    </g>
  );
  return (
    <>
      <p>
        "Tidy up" (press <kbd>L</kbd>) arranges any diagram into clean layers, using a classic
        layered-graph algorithm written from scratch in four steps. The result animates into place
        and is a single undo step.
      </p>
      <Diagram
        viewBox="0 0 780 240"
        label="The four layout steps. One: a cycle is broken by temporarily reversing one edge. Two: each node goes one layer after its deepest predecessor. Three: nodes in each layer are reordered by the average position of their neighbours, removing a crossing. Four: final coordinates are computed from real node sizes."
      >
        {panel(10, '1 · Break cycles')}
        <Box x={30} y={60} w={50} h={30} title="a" tone="sky" />
        <Box x={110} y={120} w={50} h={30} title="b" tone="sky" />
        <Box x={30} y={170} w={50} h={30} title="c" tone="sky" />
        <Arrow d="M 80 80 L 110 125" />
        <Arrow d="M 115 150 L 82 175" />
        <Arrow d="M 55 168 V 92" dashed />
        {panel(205, '2 · Layer')}
        <Box x={220} y={110} w={40} h={30} title="a" tone="indigo" />
        <Box x={285} y={70} w={40} h={30} title="b" tone="indigo" />
        <Box x={285} y={150} w={40} h={30} title="c" tone="indigo" />
        <Box x={345} y={110} w={22} h={30} title="d" tone="indigo" />
        <Arrow d="M 260 120 L 284 90" />
        <Arrow d="M 260 130 L 284 160" />
        {panel(400, '3 · Reduce crossings')}
        <Box x={420} y={70} w={40} h={30} title="p" tone="violet" />
        <Box x={420} y={150} w={40} h={30} title="q" tone="violet" />
        <Box x={510} y={70} w={40} h={30} title="x" tone="violet" />
        <Box x={510} y={150} w={40} h={30} title="y" tone="violet" />
        <Arrow d="M 460 85 H 508" flow />
        <Arrow d="M 460 165 H 508" flow delay={0.5} />
        {panel(595, '4 · Place')}
        <Box x={612} y={60} w={60} h={28} title="Start" tone="emerald" />
        <Box x={612} y={150} w={60} h={28} title="Retry" tone="emerald" />
        <Box x={700} y={105} w={58} h={28} title="Done" tone="emerald" />
        <Arrow d="M 672 74 C 690 74, 690 119, 698 119" flow />
        <Arrow d="M 672 164 C 690 164, 690 119, 698 119" flow delay={0.7} />
      </Diagram>
      <ol>
        <li>
          <strong>Break cycles.</strong> A depth-first search finds edges that point back into the
          path it's on and temporarily reverses them, so the graph has a clear direction.
        </li>
        <li>
          <strong>Assign layers.</strong> In topological order, every node goes one layer after its
          deepest predecessor (longest path), so every edge points forward.
        </li>
        <li>
          <strong>Reduce crossings.</strong> Sweeping down and up, each node is placed at the
          average position of its neighbours in the adjacent layer (the barycenter heuristic). Nodes
          that loop back are nudged to the side their loop is routed around, so the loop never cuts
          through a sibling.
        </li>
        <li>
          <strong>Place.</strong> Coordinates come from each node's real size, layers are centred,
          and the result is anchored where the diagram already was so it doesn't jump away.
        </li>
      </ol>
    </>
  );
}

/* 8 ─────────────────────────────────────────────────────────────── */

export function Widgets() {
  return (
    <>
      <p>
        A widget is a node that runs a real app: a calculator, a slider, a text box, your own
        script, a display, a chart, any HTML you paste, or a web page. Widgets are drawn inside the
        SVG with <code>&lt;foreignObject&gt;</code>, so panning, zooming, dragging, connecting and
        undo work exactly as they do for plain shapes.
      </p>
      <p>
        Running other people's code next to your diagram needs walls. Every app widget lives in its
        own <strong>sandboxed iframe</strong>: a separate document with an opaque origin that can't
        read the editor, its storage or its cookies. The only way in or out is a message.
      </p>
      <Diagram
        viewBox="0 0 780 330"
        label="The FlowSketch page, which owns the document and the widget runtime, surrounded by isolated compartments: a calculator iframe, a display iframe and a custom app iframe (each sandboxed, opaque origin), a web page iframe that keeps its own origin, and a Web Worker for scripts. All communicate only through messages."
      >
        <rect
          x={250}
          y={110}
          width={280}
          height={110}
          rx={20}
          className="fill-indigo-50 stroke-indigo-400 dark:fill-indigo-500/15 dark:stroke-indigo-400/70"
          strokeWidth={2}
        />
        <text
          x={390}
          y={146}
          textAnchor="middle"
          className="fill-slate-800 text-[15px] font-semibold dark:fill-slate-100"
        >
          FlowSketch page
        </text>
        <text
          x={390}
          y={170}
          textAnchor="middle"
          className="fill-slate-500 text-[12px] dark:fill-slate-400"
        >
          document · widget runtime
        </text>
        <text
          x={390}
          y={190}
          textAnchor="middle"
          className="fill-slate-500 text-[12px] dark:fill-slate-400"
        >
          checks every message
        </text>
        <Box
          x={20}
          y={20}
          w={200}
          h={60}
          title="Calculator iframe"
          sub="sandbox: scripts only"
          tone="sky"
        />
        <Box
          x={560}
          y={20}
          w={200}
          h={60}
          title="Display iframe"
          sub="HTML inside: no scripts"
          tone="sky"
        />
        <Box
          x={20}
          y={250}
          w={200}
          h={60}
          title="Custom app iframe"
          sub="opaque origin, https only"
          tone="violet"
        />
        <Box
          x={560}
          y={250}
          w={200}
          h={60}
          title="Script"
          sub="Web Worker · 1.5 s limit"
          tone="amber"
        />
        <Box
          x={290}
          y={250}
          w={200}
          h={60}
          title="Web page iframe"
          sub="its own origin, never ours"
          tone="rose"
        />
        <Arrow
          d="M 150 82 C 170 100, 220 120, 248 135"
          flow
          label="postMessage"
          labelAt={{ x: 170, y: 112 }}
        />
        <Arrow d="M 532 135 C 560 120, 600 100, 630 82" flow delay={0.8} />
        <Arrow d="M 248 200 C 220 215, 170 230, 150 248" dashed />
        <Arrow d="M 532 200 C 560 215, 600 230, 630 248" flow delay={1.4} />
        <Arrow d="M 390 222 V 248" dashed />
      </Diagram>
      <KeyIdea>
        The editor trusts a message only if <em>all</em> of these hold: it came from that widget's
        own iframe window (<code>event.source</code>), for web pages it came from that page's
        origin, it's a well-formed protocol message, and its value is plain JSON under 256&nbsp;kB.
        A message forged by any other frame is ignored, and a test checks that.
      </KeyIdea>
      <ul>
        <li>
          <strong>Built-in apps</strong> run with <code>sandbox="allow-scripts"</code> and a
          Content-Security-Policy that forbids network access and <code>eval</code>. The calculator
          evaluates expressions with a hand-written parser rather than <code>eval</code>.
        </li>
        <li>
          <strong>Custom apps</strong> may load https resources and call https APIs (an AI endpoint,
          for example), but still can't touch the editor.
        </li>
        <li>
          <strong>Web pages</strong> must be https and can never be FlowSketch itself: a same-origin
          page inside the sandbox could reach out and remove its own sandbox.
        </li>
        <li>
          <strong>AI output</strong> rendered as HTML by a Display widget goes into a nested iframe
          with an empty sandbox: no scripts, no forms, no navigation.
        </li>
      </ul>
    </>
  );
}

/* 9 ─────────────────────────────────────────────────────────────── */

export function ValueJourney() {
  const steps = [
    { x: 10, title: 'Calculator', sub: 'you press =', tone: 'sky' as const },
    { x: 165, title: 'Bridge', sub: 'checks the message', tone: 'slate' as const },
    { x: 320, title: 'Runtime', sub: 'stores, then delivers', tone: 'indigo' as const },
    { x: 475, title: 'Script', sub: 'input × 1.18', tone: 'amber' as const },
    { x: 630, title: 'Display', sub: 'renders 49.56', tone: 'emerald' as const },
  ];
  return (
    <>
      <p>
        Here is everything that happens between pressing <kbd>=</kbd> in a calculator and seeing the
        result, with tax, in a display two widgets away, about a second later.
      </p>
      <Diagram
        viewBox="0 0 780 250"
        label="A value's journey. The calculator posts output 42. The bridge checks the message. The runtime stores 42 and delivers it along the wire, drawn as a travelling particle. The script worker returns 49.56, which the runtime delivers to the display, which renders it."
      >
        {steps.map((step) => (
          <Box
            key={step.title}
            x={step.x}
            y={70}
            w={140}
            h={64}
            title={step.title}
            sub={step.sub}
            tone={step.tone}
          />
        ))}
        <Arrow d="M 150 102 H 163" flow duration={2.5} label="42" labelAt={{ x: 157, y: 52 }} />
        <Arrow d="M 305 102 H 318" flow delay={0.5} duration={2.5} />
        <Arrow
          d="M 460 102 H 473"
          flow
          delay={1}
          duration={2.5}
          label="42"
          labelAt={{ x: 467, y: 52 }}
        />
        <Arrow
          d="M 545 136 C 545 200, 400 200, 390 138"
          flow
          delay={1.5}
          duration={2.5}
          label="49.56"
          labelAt={{ x: 468, y: 214 }}
        />
        <Arrow
          d="M 390 68 C 420 8, 680 8, 700 68"
          flow
          delay={2}
          duration={2.5}
          label="49.56"
          labelAt={{ x: 545, y: 20 }}
        />
        <Note x={390} y={244}>
          On the canvas, every hop along a wire is drawn as a glowing particle carrying the value.
        </Note>
      </Diagram>
      <ol>
        <li>
          The calculator calls <code>flowsketch.emit(42)</code>, which posts a protocol message to
          its parent window.
        </li>
        <li>
          The widget's bridge checks the sender and the message, then hands the value to the
          runtime.
        </li>
        <li>
          The runtime stores <code>42</code> as the calculator's output and finds every wire leaving
          it. For each one it records a <em>pulse</em> (what the canvas animates) and delivers the
          value to the widget at the other end.
        </li>
        <li>
          The script widget runs your code in a fresh Web Worker with <code>input = 42</code>. It
          returns <code>49.56</code>, which is emitted the same way and arrives at the display.
        </li>
      </ol>
      <Code title="The widget protocol: any page can join a flow">{`
// From a widget to FlowSketch: send a value along this widget's wires.
parent.postMessage({ protocol: 'flowsketch-widget', version: 1, type: 'output', value: 42 }, '*');

// From FlowSketch to a widget, whenever something arrives on its wires:
// { protocol: 'flowsketch-widget', version: 1, type: 'input', value, inputs }

// Built-in and custom apps get a tiny SDK that wraps this:
flowsketch.emit(total);
flowsketch.onInput((value, inputs) => render(value));
`}</Code>
      <KeyIdea>
        Feedback loops are safe. A value identical to the last one isn't passed on again (so echoes
        settle), and a widget sending more than 100 values a second is paused with an explanation.
      </KeyIdea>
      <p>
        <strong>What browsers don't allow:</strong> no page can read values out of somebody else's
        website, because the same-origin policy forbids it, and many sites refuse to be embedded at
        all. That's why built-in apps exist, and why the protocol is opt-in: a page you control can
        join a flow with the two-line message above.
      </p>
    </>
  );
}

/* 10 ────────────────────────────────────────────────────────────── */

export function Scripts() {
  return (
    <>
      <p>
        A Script widget is a function you write. It receives <code>input</code> (the latest value)
        and <code>inputs</code> (every wire, by the source widget's name), and whatever it returns
        flows on. It can be <code>async</code>, so <code>await fetch(…)</code> to call an API works.
      </p>
      <Diagram
        viewBox="0 0 780 200"
        label="A script run. An input arrives, a fresh Web Worker is created and runs the code. If it returns within 1.5 seconds the result is emitted; if not, the worker is terminated and the card explains why. Newer input cancels a run that's still going."
      >
        <Box x={10} y={70} w={130} h={56} title="input arrives" tone="sky" />
        <Box x={190} y={70} w={150} h={56} title="new Worker" sub="isolated, no DOM" tone="amber" />
        <Box
          x={400}
          y={20}
          w={170}
          h={56}
          title="returns in time"
          sub="value is emitted"
          tone="emerald"
        />
        <Box
          x={400}
          y={124}
          w={170}
          h={56}
          title="1.5 s passes"
          sub="worker terminated"
          tone="rose"
        />
        <Box
          x={620}
          y={70}
          w={150}
          h={56}
          title="worker closed"
          sub="every run is fresh"
          tone="slate"
        />
        <Arrow d="M 140 98 H 188" flow />
        <Arrow d="M 340 90 C 370 70, 380 50, 398 48" flow delay={0.6} />
        <Arrow d="M 340 106 C 370 126, 380 146, 398 152" dashed />
        <Arrow d="M 570 48 C 600 50, 610 70, 618 90" flow delay={1.2} />
        <Arrow d="M 570 152 C 600 146, 610 126, 618 106" dashed />
      </Diagram>
      <Code title="widgets/scriptRunner.ts (simplified)">{`
const worker = new Worker(scriptWorkerUrl);          // a fresh worker for every run
const timer = setTimeout(() => {
  worker.terminate();                                // while (true) {} can't freeze the page
  resolve({ ok: false, error: 'Stopped after 1.5 s. Is there an infinite loop?' });
}, 1500);
worker.onmessage = (event) => { clearTimeout(timer); worker.terminate(); resolve(event.data); };
worker.postMessage({ code, input, inputs });
`}</Code>
      <p>
        A script with nothing wired into it runs once by itself (handy for{' '}
        <code>return [1, 2, 3]</code>). A wired script waits for its first value instead of running
        on <code>undefined</code>.
      </p>
    </>
  );
}

/* 11 ────────────────────────────────────────────────────────────── */

export function Saving() {
  return (
    <>
      <p>
        There's no backend and no account: your diagram is saved in your browser's{' '}
        <code>localStorage</code>, and the same versioned JSON format is used for export and import.
      </p>
      <Diagram
        viewBox="0 0 780 220"
        label="Saving. Edits are debounced for 400 milliseconds, validated data is written to localStorage, and the save is flushed immediately when the tab is hidden. A second open tab receives a storage event, validates the new diagram and adopts it."
      >
        <Box x={10} y={30} w={140} h={56} title="you edit" tone="sky" />
        <Box
          x={200}
          y={30}
          w={160}
          h={56}
          title="wait 400 ms"
          sub="flush if tab hides"
          tone="slate"
        />
        <Box
          x={410}
          y={30}
          w={160}
          h={56}
          title="localStorage"
          sub="versioned JSON"
          tone="indigo"
        />
        <Box
          x={620}
          y={130}
          w={150}
          h={56}
          title="other tab"
          sub="validates, adopts"
          tone="emerald"
        />
        <Box
          x={410}
          y={130}
          w={160}
          h={56}
          title="storage event"
          sub="fired in other tabs"
          tone="violet"
        />
        <Arrow d="M 150 58 H 198" flow />
        <Arrow d="M 360 58 H 408" flow delay={0.6} />
        <Arrow d="M 490 88 V 128" flow delay={1.2} />
        <Arrow d="M 572 158 H 618" flow delay={1.8} />
      </Diagram>
      <ul>
        <li>
          <strong>Validated on the way in.</strong> Anything loaded (saved data, an imported file,
          another tab's save) goes through the same Zod schema, which also checks that every edge
          points at real nodes and nothing is duplicated. Bad data never crashes the app: it's
          refused with a clear message.
        </li>
        <li>
          <strong>Several tabs</strong> stay on the same diagram. A tab waits until you finish a
          drag or a label edit before adopting changes, and identical saves are skipped, so tabs
          never bounce changes back and forth.
        </li>
        <li>
          <strong>Versions.</strong> When widgets arrived the format moved to version 2. Older files
          run through a chain of migrations before validation, so a diagram saved by any earlier
          release still opens.
        </li>
      </ul>
      <Code title="persistence/schema.ts">{`
const MIGRATIONS = {
  1: (doc) => ({ ...doc, version: 2 }),   // v2 added optional widgets; nothing else changed
};
for (let version = fromVersion; version < DOC_VERSION; version++) doc = MIGRATIONS[version](doc);
`}</Code>
    </>
  );
}

/* 12 ────────────────────────────────────────────────────────────── */

export function Export() {
  return (
    <>
      <p>
        Exports are built from the document, not by copying what's on screen, so they never include
        selection outlines, ports or toolbars.
      </p>
      <Diagram
        viewBox="0 0 780 210"
        label="Exports. The document is turned into a standalone SVG string. That SVG is also drawn onto a canvas at twice the size to make a PNG. The document can be written as versioned JSON, which import reads back."
      >
        <Box x={10} y={77} w={150} h={56} title="document" tone="indigo" />
        <Box
          x={240}
          y={10}
          w={190}
          h={56}
          title="SVG string"
          sub="framed to the content"
          tone="sky"
        />
        <Box
          x={240}
          y={144}
          w={190}
          h={56}
          title="JSON"
          sub="same format as autosave"
          tone="emerald"
        />
        <Box
          x={520}
          y={10}
          w={250}
          h={56}
          title="canvas at 2× → PNG"
          sub="scaled down only above 8192 px"
          tone="violet"
        />
        <Arrow d="M 160 95 C 200 80, 210 40, 238 38" flow />
        <Arrow d="M 160 115 C 200 130, 210 170, 238 172" flow delay={0.7} />
        <Arrow d="M 430 38 H 518" flow delay={1.2} />
      </Diagram>
      <p>
        The SVG uses only presentation attributes (no classes, styles or scripts), labels are
        escaped, and its viewBox is the exact bounds of the content, including edges that curve
        outside the nodes. Widgets export as titled cards: a live app can't live inside a static
        file, but its place in the flow can.
      </p>
    </>
  );
}

/* 13 ────────────────────────────────────────────────────────────── */

export function Quality() {
  const stages = ['Lint', 'Format', 'Typecheck', 'Unit tests', 'Build', 'E2E (Chromium)'];
  return (
    <>
      <p>
        Every change goes through the same pipeline locally and on GitHub Actions. Nothing merges
        unless all of it passes.
      </p>
      <Diagram
        viewBox="0 0 780 120"
        label="The CI pipeline: lint, format check, typecheck, unit tests, production build, then end-to-end tests in Chromium."
      >
        {stages.map((stage, i) => (
          <g key={stage}>
            <Box
              x={10 + i * 128}
              y={30}
              w={112}
              h={56}
              title={stage}
              tone={i === stages.length - 1 ? 'emerald' : 'slate'}
            />
            {i < stages.length - 1 && (
              <Arrow
                d={`M ${122 + i * 128} 58 H ${136 + i * 128}`}
                flow
                delay={i * 0.3}
                duration={1.6}
              />
            )}
          </g>
        ))}
      </Diagram>
      <ul>
        <li>
          <strong>Unit tests</strong> (Vitest) cover the pure modules in depth: zoom math, curves,
          layout, the schema and migrations, the dataflow runtime, the script runner and the iframe
          protocol.
        </li>
        <li>
          <strong>End-to-end tests</strong> (Playwright) drive the real app: dragging, zooming
          within 1&nbsp;px, connecting ports, undo, reload, exports, two tabs, typing into a
          calculator inside its iframe, a script stuck in an infinite loop, and a forged message
          being ignored.
        </li>
        <li>
          <strong>Accessibility</strong> is built in: every node is reachable with Tab, selection
          changes are announced to screen readers, colours are contrast-tested in both themes, and
          motion respects your system setting.
        </li>
      </ul>
    </>
  );
}
