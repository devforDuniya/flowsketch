import { createEmptyDoc } from '../model/doc';
import type { DiagramDoc } from '../model/types';
import { parseDiagramJson } from './schema';

export const STORAGE_KEY = 'flowsketch:diagram';

/** Minimal slice of the Web Storage API, so tests can pass a fake. */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

const LOG_PREFIX = '[FlowSketch]';

/**
 * localStorage, or null when the browser blocks it. Merely reading
 * window.localStorage throws a SecurityError when site data is disabled.
 */
export function browserStorage(): KeyValueStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Reads the saved diagram. Never throws: anything missing, unreadable or
 * invalid results in an empty diagram, and anything unexpected is logged as
 * a warning so the cause can be found without breaking the app.
 */
export function loadDiagram(storage: KeyValueStorage | null): DiagramDoc {
  if (!storage) return createEmptyDoc();
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (error) {
    console.warn(`${LOG_PREFIX} Could not read the saved diagram; starting empty.`, error);
    return createEmptyDoc();
  }
  if (raw === null) return createEmptyDoc();

  const result = parseDiagramJson(raw);
  if (!result.ok) {
    console.warn(
      `${LOG_PREFIX} Ignoring the saved diagram because it is invalid; starting empty.\n${result.error}`,
    );
    return createEmptyDoc();
  }
  return result.doc;
}

/** Writes the diagram. Returns false (and warns) if storage is full or unavailable. */
export function saveDiagram(storage: KeyValueStorage | null, doc: DiagramDoc): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(doc));
    return true;
  } catch (error) {
    console.warn(`${LOG_PREFIX} Could not save the diagram (storage may be full).`, error);
    return false;
  }
}
