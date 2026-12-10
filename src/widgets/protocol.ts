import { z } from 'zod';

/** Every message between FlowSketch and a widget iframe carries these two fields. */
export const PROTOCOL = 'flowsketch-widget';
export const PROTOCOL_VERSION = 1;

/** Values travelling along wires: JSON data, capped so one widget can't flood the pipeline. */
export type WidgetValue = unknown;
export const MAX_VALUE_BYTES = 256 * 1024;

/**
 * `again` marks an output the widget re-sends when the editor says hello: the
 * editor may have missed it (it wasn't listening yet), or may already have it.
 */
export type MessageFromWidget =
  { type: 'ready' } | { type: 'output'; value: WidgetValue; again?: boolean };

/**
 * `hello` asks an already-loaded widget to say ready (and re-send its last
 * output), so a handshake can't be lost to timing. An input marked `again`
 * is a resend the widget may already have.
 */
export type MessageToWidget =
  | { type: 'input'; value: WidgetValue; inputs: Record<string, WidgetValue>; again?: boolean }
  | { type: 'theme'; theme: 'light' | 'dark' }
  | { type: 'hello' };

const envelope = { protocol: z.literal(PROTOCOL), version: z.literal(PROTOCOL_VERSION) };
const fromWidgetSchema = z.discriminatedUnion('type', [
  z.object({ ...envelope, type: z.literal('ready') }),
  z.object({
    ...envelope,
    type: z.literal('output'),
    value: z.unknown(),
    again: z.boolean().optional(),
  }),
]);

/**
 * Checks a value can travel along a wire: plain JSON (no functions, DOM
 * nodes, cycles, NaN/Infinity), within the size cap.
 */
/**
 * JSON.stringify that rejects NaN/Infinity. The declared return type is the
 * truth at runtime: the DOM typings say `string`, but functions and symbols
 * serialise to undefined.
 */
function strictStringify(value: unknown): string | undefined {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('non-finite number');
    return v;
  });
}

export function checkValue(value: WidgetValue): { ok: true } | { ok: false; error: string } {
  if (value === undefined) return { ok: false, error: 'Nothing to send (the value is undefined).' };
  let json: string | undefined;
  try {
    json = strictStringify(value);
  } catch (error) {
    if (error instanceof Error && error.message === 'non-finite number') {
      return {
        ok: false,
        error:
          'The result is NaN or Infinity, which can’t be sent. Is an input missing or not a number?',
      };
    }
    return { ok: false, error: `Only plain JSON can travel along a wire (${String(error)}).` };
  }
  if (json === undefined) return { ok: false, error: 'Only plain JSON can travel along a wire.' };
  if (json.length > MAX_VALUE_BYTES) {
    return {
      ok: false,
      error: `The value is too large to send (${Math.round(json.length / 1024)} kB, limit 256 kB).`,
    };
  }
  return { ok: true };
}

/**
 * Validates a postMessage payload from a widget. Anything that isn't a
 * well-formed protocol message (other libraries post messages too) is
 * ignored by returning null; outputs that aren't sendable values are dropped.
 */
export function parseWidgetMessage(data: unknown): MessageFromWidget | null {
  const result = fromWidgetSchema.safeParse(data);
  if (!result.success) return null;
  if (result.data.type === 'output') {
    if (!checkValue(result.data.value).ok) return null;
    return result.data.again
      ? { type: 'output', value: result.data.value, again: true }
      : { type: 'output', value: result.data.value };
  }
  return { type: 'ready' };
}

export function messageToWidget(message: MessageToWidget): MessageToWidget & typeof envelopeValue {
  return { ...envelopeValue, ...message };
}

const envelopeValue = { protocol: PROTOCOL, version: PROTOCOL_VERSION } as const;

/** Short, single-line preview of a value for badges and chips. */
export function previewValue(value: WidgetValue, maxLength = 24): string {
  let text: string;
  if (typeof value === 'number')
    text = Number.isInteger(value) ? String(value) : String(Number(value.toFixed(6)));
  else if (typeof value === 'string') text = value.replace(/\s+/g, ' ').trim();
  else if (value === null || typeof value === 'boolean') text = String(value);
  else if (Array.isArray(value)) text = `[${value.length} item${value.length === 1 ? '' : 's'}]`;
  else if (typeof value === 'object') text = `{${Object.keys(value).slice(0, 3).join(', ')}}`;
  else text = `[${typeof value}]`;
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}
