import type { DocumentStoreApi } from '../store/documentStore';
import { saveDiagram, type KeyValueStorage } from './storage';

export const AUTOSAVE_DELAY_MS = 400;

export interface AutosaveOptions {
  store: DocumentStoreApi;
  storage: KeyValueStorage | null;
  delayMs?: number;
  /** Where to listen for pagehide/visibilitychange; injectable for tests. */
  target?: Pick<Window, 'addEventListener' | 'removeEventListener'> & {
    document: Pick<Document, 'visibilityState'>;
  };
}

/**
 * Saves the document a short while after it stops changing (debounced), so a
 * burst of edits is one write. Skips saving while a gesture is in progress,
 * since the document is mid-drag and will change again on commit.
 *
 * Pending changes are flushed immediately when the page is hidden or
 * unloaded, so a quick reload or tab close doesn't lose the last edit.
 *
 * Returns a function that stops autosaving (flushing anything pending).
 */
export function startAutosave({
  store,
  storage,
  delayMs = AUTOSAVE_DELAY_MS,
  target = window,
}: AutosaveOptions): () => void {
  let lastSaved = store.getState().doc;
  // Content as last written (or as found in storage at start). Skipping
  // identical writes matters with several tabs open: adopting another tab's
  // save must not write the same content back and wake that tab again.
  let lastJson = JSON.stringify(lastSaved);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    const { doc, transactionBase } = store.getState();
    if (transactionBase !== null || doc === lastSaved) return;
    const json = JSON.stringify(doc);
    if (json === lastJson) {
      lastSaved = doc;
      return;
    }
    if (saveDiagram(storage, doc)) {
      lastSaved = doc;
      lastJson = json;
    }
  };

  const unsubscribe = store.subscribe((state) => {
    if (state.transactionBase !== null || state.doc === lastSaved) return;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(flush, delayMs);
  });

  const onPageHide = () => {
    flush();
  };
  const onVisibilityChange = () => {
    if (target.document.visibilityState === 'hidden') flush();
  };
  target.addEventListener('pagehide', onPageHide);
  target.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    flush();
    unsubscribe();
    target.removeEventListener('pagehide', onPageHide);
    target.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
