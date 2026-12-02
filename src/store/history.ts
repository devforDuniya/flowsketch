import { castDraft, produceWithPatches, type Draft, type Patch } from 'immer';
import type { DiagramDoc } from '../model/types';

/** One undo step: the patches that made the change, and the patches that revert it. */
export interface HistoryEntry {
  readonly patches: Patch[];
  readonly inversePatches: Patch[];
}

/** Oldest steps are dropped beyond this, so memory stays bounded in long sessions. */
export const HISTORY_LIMIT = 200;

export function pushEntry(stack: readonly HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const next = [...stack, entry];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

function shallowEqual(a: object, b: object): boolean {
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  return aKeys.every(
    (key) => (a as Record<string, unknown>)[key] === (b as Record<string, unknown>)[key],
  );
}

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a === b || (a.length === b.length && a.every((id, i) => id === b[i]));
}

function syncRecord<T extends object>(
  draft: Record<string, Draft<T>>,
  base: Readonly<Record<string, T>>,
  next: Readonly<Record<string, T>>,
): void {
  for (const [id, value] of Object.entries(next)) {
    const previous = base[id];
    // Reference check first: thanks to structural sharing, untouched entries
    // are the same object and cost one comparison. Shallow-equal catches an
    // entry that was changed and then changed back (e.g. dragged out and back).
    if (previous === value || (previous !== undefined && shallowEqual(previous, value))) continue;
    draft[id] = castDraft(value);
  }
  for (const id of Object.keys(base)) {
    if (!(id in next)) delete draft[id];
  }
}

/**
 * One history entry that turns `base` into `next`, or null if they're
 * equivalent. Used to collapse a whole gesture (hundreds of intermediate
 * updates during a drag) into a single undo step: the patches describe the
 * net change only, so their size depends on how many nodes moved, not on
 * how many pointermove events fired.
 */
export function diffDocuments(base: DiagramDoc, next: DiagramDoc): HistoryEntry | null {
  if (base === next) return null;
  const [, patches, inversePatches] = produceWithPatches(base, (draft) => {
    syncRecord(draft.nodes, base.nodes, next.nodes);
    syncRecord(draft.edges, base.edges, next.edges);
    if (!sameIds(base.nodeOrder, next.nodeOrder)) draft.nodeOrder = castDraft(next.nodeOrder);
  });
  return patches.length > 0 ? { patches, inversePatches } : null;
}
