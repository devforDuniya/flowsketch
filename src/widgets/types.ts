import type { Size } from '../geometry/types';

export const WIDGET_TYPES = [
  'calculator',
  'number',
  'text',
  'script',
  'display',
  'chart',
  'html',
  'url',
] as const;
export type WidgetType = (typeof WIDGET_TYPES)[number];

export const DISPLAY_MODES = ['auto', 'text', 'json', 'markdown', 'html'] as const;
export type DisplayMode = (typeof DISPLAY_MODES)[number];

/**
 * A node that is a live widget. Config fields are flat and optional (each
 * type reads the ones it needs) so the persisted shape stays simple to
 * validate and to migrate.
 */
export interface WidgetSpec {
  type: WidgetType;
  /** url: the page to embed (https only). */
  url?: string;
  /** html: a user-supplied app; gets the FlowSketch SDK injected. */
  html?: string;
  /** script: body of a function of (input, inputs) whose return value is the output. */
  code?: string;
  /** display: how incoming values are rendered. */
  display?: DisplayMode;
  /** number: slider range and starting value. */
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  /** text: starting text. */
  text?: string;
}

/** Smallest a widget may be resized to: room for its header, app and footer. */
export const WIDGET_MIN_SIZE: Size = { width: 160, height: 120 };

export const MAX_HTML_LENGTH = 100_000;
export const MAX_CODE_LENGTH = 20_000;
export const MAX_URL_LENGTH = 2048;
export const MAX_TEXT_LENGTH = 10_000;

export interface WidgetMeta {
  name: string;
  description: string;
  size: Size;
  /** Whether it produces an output other widgets can consume. */
  emits: boolean;
  /** Whether it reacts to incoming values. */
  accepts: boolean;
  defaults: Omit<WidgetSpec, 'type'>;
}

export const WIDGET_META: Record<WidgetType, WidgetMeta> = {
  calculator: {
    name: 'Calculator',
    description: 'A calculator app in a sandboxed iframe. Emits the result when you press =.',
    size: { width: 256, height: 380 },
    emits: true,
    accepts: true,
    defaults: {},
  },
  number: {
    name: 'Number',
    description: 'A slider and number field. Emits the value as you change it.',
    size: { width: 288, height: 200 },
    emits: true,
    accepts: false,
    defaults: { min: 0, max: 100, step: 1, value: 42 },
  },
  text: {
    name: 'Text',
    description: 'A text box, e.g. a prompt. Emits what you type.',
    size: { width: 320, height: 208 },
    emits: true,
    accepts: false,
    defaults: { text: 'Summarise the quarterly numbers in two sentences.' },
  },
  script: {
    name: 'Script',
    description: 'Your JavaScript transform. Runs in a time-limited Web Worker on every input.',
    size: { width: 320, height: 224 },
    emits: true,
    accepts: true,
    defaults: {
      code: '// `input` is the latest value; `inputs` has every wire by name.\nreturn input * 2;',
    },
  },
  display: {
    name: 'Display',
    description: 'Renders whatever arrives: numbers, text, JSON, Markdown or sandboxed HTML.',
    size: { width: 320, height: 224 },
    emits: false,
    accepts: true,
    defaults: { display: 'auto' },
  },
  chart: {
    name: 'Chart',
    description: 'Plots incoming numbers (or arrays of numbers) as a live chart.',
    size: { width: 352, height: 240 },
    emits: false,
    accepts: true,
    defaults: {},
  },
  html: {
    name: 'Custom app',
    description: 'Paste any HTML/JS app. It can call flowsketch.emit() and flowsketch.onInput().',
    size: { width: 336, height: 256 },
    emits: true,
    accepts: true,
    defaults: {
      html: '<button id="go">Roll a die</button>\n<p id="out"></p>\n<script>\n  go.onclick = () => {\n    const n = 1 + Math.floor(Math.random() * 6);\n    out.textContent = n;\n    flowsketch.emit(n);\n  };\n</script>',
    },
  },
  url: {
    name: 'Web page',
    description:
      'Embeds an https page. Emits values only if the page speaks the FlowSketch protocol.',
    size: { width: 448, height: 320 },
    emits: true,
    accepts: true,
    defaults: { url: 'https://en.wikipedia.org/wiki/Flowchart' },
  },
};
