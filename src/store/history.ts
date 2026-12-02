import type { Patch } from 'immer';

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
