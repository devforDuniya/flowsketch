import type { DiagramDoc } from '../model/types';
import type { DocumentStoreApi } from '../store/documentStore';
import { parseDiagramJson } from './schema';
import { STORAGE_KEY } from './storage';

export interface TabSyncOptions {
  store: DocumentStoreApi;
  /** Whether it's safe to swap the document right now (e.g. not while a label is being edited). */
  canApply?: () => boolean;
  onApplied?: () => void;
  target?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
}

/**
 * Keeps several open FlowSketch tabs on the same diagram. Without this, each
 * tab autosaves over the other and the last one to save silently wins.
 *
 * The browser fires `storage` in *other* tabs when one writes localStorage.
 * This tab then validates the incoming diagram (same parser as import) and
 * adopts it, unless it's identical to what's already showing. Mid-gesture
 * (a drag's transaction) or while editing a label, the update waits and is
 * applied as soon as that finishes. Adopting resets this tab's undo history,
 * which can't describe changes made elsewhere.
 */
export function startTabSync({
  store,
  canApply = () => true,
  onApplied,
  target = window,
}: TabSyncOptions): () => void {
  let pending: DiagramDoc | null = null;

  const busy = () => store.getState().transactionBase !== null || !canApply();

  const apply = (doc: DiagramDoc) => {
    if (JSON.stringify(doc) === JSON.stringify(store.getState().doc)) return;
    store.getState().loadDocument(doc);
    onApplied?.();
  };

  const tryPending = () => {
    if (pending && !busy()) {
      const doc = pending;
      pending = null;
      apply(doc);
    }
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || event.newValue === null) return;
    const result = parseDiagramJson(event.newValue);
    if (!result.ok) {
      console.warn('[FlowSketch] Ignoring an invalid diagram saved by another tab.', result.error);
      return;
    }
    pending = result.doc;
    tryPending();
  };

  target.addEventListener('storage', onStorage as EventListener);
  // Apply a waiting update once the gesture in progress ends.
  const unsubscribe = store.subscribe(tryPending);
  const retry = setInterval(tryPending, 500);
  return () => {
    target.removeEventListener('storage', onStorage as EventListener);
    unsubscribe();
    clearInterval(retry);
  };
}
