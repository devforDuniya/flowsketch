import { evaluateArithmetic, highlightJson } from './appLogic';
import { markdownToHtml } from './markdown';
import { normalizeNumberConfig } from './numberConfig';
import { PROTOCOL, PROTOCOL_VERSION } from './protocol';
import { WIDGET_META, type WidgetSpec } from './types';

/**
 * Built-in widgets are complete HTML documents rendered in sandboxed iframes
 * (srcdoc, sandbox="allow-scripts", so an opaque origin with no access to the
 * app). Each gets the FlowSketch SDK and a Content-Security-Policy.
 */

/** Built-in apps: no network, no eval. */
export const STRICT_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:";

/** Custom apps may load https resources and call https APIs (e.g. an AI endpoint). */
export const CUSTOM_CSP =
  "default-src 'none'; script-src 'unsafe-inline' https:; style-src 'unsafe-inline' https:; img-src data: https:; font-src data: https:; media-src data: https:; connect-src https:";

/** Embeds JSON in an inline <script> safely: `</script>` and U+2028/9 can't break out. */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * The widget-side SDK: `flowsketch.emit(value)` sends an output along the
 * widget's wires; `flowsketch.onInput(fn)` receives (value, inputs) whenever
 * something arrives. Only messages from the parent window are trusted. Each
 * arrival briefly glows the widget's frame so data movement is visible.
 */
export const SDK = `(() => {
  const P = ${jsonForScript(PROTOCOL)}, V = ${PROTOCOL_VERSION};
  const listeners = [];
  let latest = null;
  let lastOutput;
  let hasOutput = false;
  const send = (message) => parent.postMessage(Object.assign({ protocol: P, version: V }, message), '*');
  const glow = () => {
    const body = document.body;
    if (!body) return;
    body.classList.remove('fs-received');
    void body.offsetWidth;
    body.classList.add('fs-received');
  };
  window.flowsketch = {
    emit(value) {
      try { JSON.stringify(value); } catch (error) { console.error('flowsketch.emit: value must be JSON', error); return; }
      lastOutput = value;
      hasOutput = true;
      send({ type: 'output', value });
    },
    onInput(listener) {
      listeners.push(listener);
      if (latest) listener(latest.value, latest.inputs);
    },
    get input() { return latest ? latest.value : undefined; },
    get inputs() { return latest ? latest.inputs : {}; },
  };
  addEventListener('message', (event) => {
    if (event.source !== parent) return;
    const message = event.data;
    if (!message || message.protocol !== P) return;
    if (message.type === 'hello') {
      send({ type: 'ready' });
      if (hasOutput) send({ type: 'output', value: lastOutput, again: true });
    } else if (message.type === 'input') {
      // A resend of what this widget already shows changes nothing.
      if (message.again && latest && JSON.stringify([latest.value, latest.inputs]) === JSON.stringify([message.value, message.inputs])) return;
      latest = message;
      glow();
      for (const listener of listeners) {
        try { listener(message.value, message.inputs); } catch (error) { console.error(error); }
      }
    } else if (message.type === 'theme') {
      document.documentElement.dataset.theme = message.theme;
    }
  });
  send({ type: 'ready' });
})();`;

const BASE_CSS = `
:root { color-scheme: light; --bg: #fffdf9; --fg: #1c1916; --muted: #7d7468; --line: #e0d9ce; --accent: #c93f13;
  --accent-soft: #fff3ed; --key: #efeae2; --flow: #1b9886; font: 14px/1.45 Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; }
:root[data-theme='dark'] { color-scheme: dark; --bg: #1a1714; --fg: #efeae2; --muted: #a39a8c; --line: #312c27;
  --accent: #f4703f; --accent-soft: #3b1007; --key: #2a2521; --flow: #36b5a0; }
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: var(--bg); color: var(--fg); }
body { padding: 12px; overflow: auto; }
body.fs-received { animation: fs-received 0.8s ease-out; }
@keyframes fs-received { 0% { box-shadow: inset 0 0 0 2px var(--flow), inset 0 0 24px rgb(27 152 134 / 0.25); } 100% { box-shadow: inset 0 0 0 2px transparent; } }
button, input, textarea, select { font: inherit; color: inherit; }
.muted { color: var(--muted); font-size: 12px; }
.waiting { color: var(--muted); display: flex; align-items: center; justify-content: center; height: 100%; text-align: center; }
.waiting::after { content: '…'; animation: dots 1.2s steps(3) infinite; display: inline-block; width: 1em; text-align: left; }
@keyframes dots { 0% { clip-path: inset(0 66% 0 0); } 100% { clip-path: inset(0 0 0 0); } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;

function documentFor(options: {
  title: string;
  body: string;
  css?: string;
  script?: string;
  csp: string;
}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${options.csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(options.title)}</title>
<style>${BASE_CSS}${options.css ?? ''}</style>
<script>${SDK}</script></head>
<body>${options.body}<script>${options.script ?? ''}</script></body></html>`;
}

function calculator(): string {
  const keys = [
    'C',
    '±',
    '%',
    '÷',
    '7',
    '8',
    '9',
    '×',
    '4',
    '5',
    '6',
    '−',
    '1',
    '2',
    '3',
    '+',
    '0',
    '.',
    '⌫',
    '=',
  ];
  return documentFor({
    title: 'Calculator',
    csp: STRICT_CSP,
    css: `
/* Fill the widget at any size: the keypad takes whatever height is left. */
body { padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.screen { flex: none; border-radius: 12px; background: var(--accent-soft); padding: 8px 12px; text-align: right; }
.expr { min-height: 18px; color: var(--muted); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
output { display: block; font-size: 30px; font-weight: 600; letter-spacing: -0.02em; overflow: hidden; text-overflow: ellipsis; }
.keys { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(5, 1fr); gap: 6px; }
button { border: 0; border-radius: 10px; padding: 0; min-height: 0; background: var(--key); cursor: pointer; font-weight: 500; transition: transform .06s, filter .15s; }
button:hover { filter: brightness(0.96); } button:active { transform: scale(0.95); }
button.op { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
button.eq { background: linear-gradient(135deg, #e5521f, #a53212); color: white; font-weight: 700; }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }`,
    body: `<div class="screen"><div class="expr" id="expr"></div><output id="out" aria-live="polite">0</output></div>
<div class="keys">${keys
      .map((key) => {
        const kind = key === '=' ? 'eq' : '÷×−+%±'.includes(key) ? 'op' : '';
        return `<button type="button" class="${kind}" data-key="${key}">${key}</button>`;
      })
      .join('')}</div>`,
    script: `
const evaluate = ${evaluateArithmetic.toString()};
let expr = '';
const out = document.getElementById('out'), exprEl = document.getElementById('expr');
const show = (value) => { out.textContent = value === '' ? '0' : value; };
const press = (key) => {
  if (key === 'C') { expr = ''; exprEl.textContent = ''; show(''); return; }
  if (key === '⌫') { expr = expr.slice(0, -1); show(expr); return; }
  if (key === '±') { expr = expr.startsWith('-') ? expr.slice(1) : '-' + expr; show(expr); return; }
  if (key === '=') {
    const result = evaluate(expr);
    if (result === null) { out.textContent = 'Error'; return; }
    exprEl.textContent = expr + ' =';
    expr = String(result);
    show(expr);
    flowsketch.emit(result);
    return;
  }
  expr += key;
  show(expr);
};
document.querySelector('.keys').addEventListener('click', (event) => {
  const key = event.target.closest('button')?.dataset.key;
  if (key) press(key);
});
addEventListener('keydown', (event) => {
  const map = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', Escape: 'C' };
  const key = map[event.key] ?? (/^[0-9.+%()]$/.test(event.key) ? event.key : null);
  if (key) { event.preventDefault(); press(key); }
});
flowsketch.onInput((value) => {
  if (typeof value === 'number') { expr = String(value); exprEl.textContent = 'from wire'; show(expr); }
});`,
  });
}

function numberInput(spec: WidgetSpec): string {
  const config = normalizeNumberConfig(spec);
  return documentFor({
    title: 'Number',
    csp: STRICT_CSP,
    css: `
.big { font-size: 34px; font-weight: 700; letter-spacing: -0.03em; background: linear-gradient(135deg, #c93f13, #933c73); -webkit-background-clip: text; background-clip: text; color: transparent; }
.row { display: flex; gap: 10px; align-items: center; margin-top: 8px; }
input[type=range] { flex: 1; accent-color: var(--accent); }
input[type=number] { width: 84px; padding: 6px 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }`,
    body: `<div class="muted">Value</div><div class="big" id="big"></div>
<div class="row"><input type="range" id="range" aria-label="Value slider"><input type="number" id="num" aria-label="Value"></div>`,
    script: `
const config = ${jsonForScript(config)};
const range = document.getElementById('range'), num = document.getElementById('num'), big = document.getElementById('big');
for (const el of [range, num]) { el.min = config.min; el.max = config.max; el.step = config.step; }
const set = (value, from) => {
  if (!Number.isFinite(value)) return;
  if (from !== range) range.value = value;
  if (from !== num) num.value = value;
  big.textContent = Number(value).toLocaleString();
  flowsketch.emit(Number(value));
};
range.addEventListener('input', () => set(Number(range.value), range));
num.addEventListener('input', () => set(Number(num.value), num));
set(config.value);`,
  });
}

function textInput(spec: WidgetSpec): string {
  return documentFor({
    title: 'Text',
    csp: STRICT_CSP,
    css: `
body { display: flex; flex-direction: column; gap: 6px; }
textarea { flex: 1; resize: none; border: 1px solid var(--line); border-radius: 10px; padding: 10px; background: var(--bg); line-height: 1.5; }
textarea:focus { outline: 2px solid var(--accent); outline-offset: 0; }`,
    body: `<textarea id="text" aria-label="Text" spellcheck="true"></textarea><div class="muted" id="count"></div>`,
    script: `
const text = document.getElementById('text'), count = document.getElementById('count');
text.value = ${jsonForScript(spec.text ?? '')};
let timer = 0;
const update = () => { count.textContent = text.value.length + ' characters'; flowsketch.emit(text.value); };
text.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 250); count.textContent = 'typing…'; });
update();`,
  });
}

function display(spec: WidgetSpec): string {
  return documentFor({
    title: 'Display',
    csp: STRICT_CSP,
    css: `
#view { height: 100%; }
.number { height: 100%; display: grid; place-content: center; text-align: center; }
.number strong { font-size: 44px; letter-spacing: -0.03em; background: linear-gradient(135deg, #127a6d, #1b9886); -webkit-background-clip: text; background-clip: text; color: transparent; }
.md h1, .md h2, .md h3 { margin: 0.4em 0 0.3em; line-height: 1.2; } .md h1 { font-size: 20px; } .md h2 { font-size: 17px; } .md h3 { font-size: 15px; }
.md p { margin: 0.4em 0; } .md ul, .md ol { margin: 0.4em 0; padding-left: 1.3em; }
.md code { background: var(--accent-soft); border-radius: 4px; padding: 0 4px; font-size: 12px; }
.md pre { background: var(--key); padding: 8px; border-radius: 8px; overflow: auto; } .md pre code { background: none; padding: 0; }
.md a { color: var(--accent); }
pre.json { margin: 0; font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; word-break: break-word; }
.j-key { color: #933c73; } .j-string { color: #127a6d; } .j-number { color: #c93f13; } .j-boolean, .j-null { color: #a35209; }
:root[data-theme='dark'] .j-key { color: #dfa6cd; } :root[data-theme='dark'] .j-string { color: #6bd1bd; } :root[data-theme='dark'] .j-number { color: #fb9a72; }
.plain { white-space: pre-wrap; word-break: break-word; }
iframe { width: 100%; height: 100%; border: 0; border-radius: 8px; background: white; }
.fade { animation: fade .35s ease-out; } @keyframes fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }`,
    body: `<div id="view"><div class="waiting">Waiting for input</div></div>`,
    script: `
const toHtml = ${markdownToHtml.toString()};
const highlight = ${highlightJson.toString()};
const mode = ${jsonForScript(spec.display ?? 'auto')};
const view = document.getElementById('view');
const escape = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const render = (value) => {
  view.className = 'fade';
  void view.offsetWidth;
  if (typeof value === 'number' && (mode === 'auto' || mode === 'text')) {
    view.innerHTML = '<div class="number"><strong>' + escape(value.toLocaleString(undefined, { maximumFractionDigits: 6 })) + '</strong></div>';
    return;
  }
  const kind = mode !== 'auto' ? mode
    : typeof value !== 'string' ? 'json'
    : /^\\s*</.test(value) ? 'html'
    : 'markdown';
  if (kind === 'json' || (typeof value !== 'string' && kind !== 'html')) {
    view.innerHTML = '<pre class="json">' + highlight(value) + '</pre>';
  } else if (kind === 'html') {
    // Untrusted HTML (e.g. AI output) renders in a nested iframe with an
    // empty sandbox: no scripts, no forms, no navigation.
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', '');
    frame.setAttribute('title', 'Rendered HTML');
    frame.srcdoc = typeof value === 'string' ? value : JSON.stringify(value);
    view.replaceChildren(frame);
  } else if (kind === 'markdown') {
    view.innerHTML = '<div class="md">' + toHtml(String(value)) + '</div>';
  } else {
    view.innerHTML = '<div class="plain">' + escape(String(value)) + '</div>';
  }
};
flowsketch.onInput(render);`,
  });
}

function chart(): string {
  return documentFor({
    title: 'Chart',
    csp: STRICT_CSP,
    css: `
body { display: flex; flex-direction: column; padding: 10px 12px; }
.top { display: flex; justify-content: space-between; align-items: baseline; }
.last { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
svg { flex: 1; width: 100%; overflow: visible; }
.line { fill: none; stroke: url(#stroke); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
.area { fill: url(#fill); }
.dot { fill: var(--accent); } .halo { fill: var(--accent); opacity: .25; transform-box: fill-box; transform-origin: center; animation: halo 1.4s ease-out infinite; }
@keyframes halo { from { transform: scale(1); opacity: .35; } to { transform: scale(3); opacity: 0; } }
.axis { stroke: var(--line); }`,
    body: `<div class="top"><span class="muted" id="range">Waiting for numbers</span><span class="last" id="last"></span></div>
<svg id="chart" viewBox="0 0 300 140" preserveAspectRatio="none" role="img" aria-label="Chart of incoming values">
<defs><linearGradient id="stroke" x1="0" x2="1"><stop offset="0" stop-color="#1b9886"/><stop offset="1" stop-color="#e5521f"/></linearGradient>
<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b9886" stop-opacity=".35"/><stop offset="1" stop-color="#1b9886" stop-opacity="0"/></linearGradient></defs>
<line class="axis" x1="0" y1="139" x2="300" y2="139"/><path class="area" id="area"/><path class="line" id="line"/><circle class="halo" id="halo" r="4"/><circle class="dot" id="dot" r="3.5"/></svg>`,
    script: `
const MAX = 40;
let series = [];
const $ = (id) => document.getElementById(id);
const draw = () => {
  if (series.length === 0) return;
  const min = Math.min(...series), max = Math.max(...series), span = max - min || 1;
  const x = (i) => series.length === 1 ? 150 : (i / (series.length - 1)) * 300;
  const y = (v) => 132 - ((v - min) / span) * 120;
  const points = series.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1));
  $('line').setAttribute('d', 'M' + points.join(' L'));
  $('area').setAttribute('d', 'M' + points.join(' L') + ' L' + x(series.length - 1) + ',140 L' + x(0) + ',140 Z');
  const lx = x(series.length - 1), ly = y(series[series.length - 1]);
  for (const id of ['dot', 'halo']) { $(id).setAttribute('cx', lx); $(id).setAttribute('cy', ly); }
  $('last').textContent = Number(series[series.length - 1].toFixed(4)).toLocaleString();
  $('range').textContent = series.length + ' point' + (series.length === 1 ? '' : 's') + ' · min ' + Number(min.toFixed(4)) + ' · max ' + Number(max.toFixed(4));
};
flowsketch.onInput((value) => {
  if (typeof value === 'number') series = [...series, value].slice(-MAX);
  else if (Array.isArray(value)) series = value.filter((v) => typeof v === 'number').slice(-MAX);
  else if (value && typeof value === 'object') series = Object.values(value).filter((v) => typeof v === 'number').slice(-MAX);
  draw();
});`,
  });
}

function customApp(spec: WidgetSpec): string {
  return documentFor({
    title: 'Custom app',
    csp: CUSTOM_CSP,
    css: `button { border: 0; border-radius: 10px; padding: 8px 14px; background: linear-gradient(135deg, #e5521f, #a53212); color: white; font-weight: 600; cursor: pointer; }`,
    body: spec.html ?? '',
  });
}

/**
 * The srcdoc for a widget, or null for widgets that aren't srcdoc apps
 * (scripts run in a Worker; web pages load their URL).
 */
export function widgetDocument(spec: WidgetSpec): string | null {
  switch (spec.type) {
    case 'calculator':
      return calculator();
    case 'number':
      return numberInput({ ...WIDGET_META.number.defaults, ...spec });
    case 'text':
      return textInput(spec);
    case 'display':
      return display(spec);
    case 'chart':
      return chart();
    case 'html':
      return customApp(spec);
    case 'script':
    case 'url':
      return null;
  }
}
