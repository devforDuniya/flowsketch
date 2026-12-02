import type { DiagramDoc } from '../model/types';

/** Pretty-printed, versioned JSON: the same shape autosave stores and import accepts. */
export function exportJson(doc: DiagramDoc): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}
