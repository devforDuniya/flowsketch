import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { startAutosave } from './autosave';
import { browserStorage, loadDiagram } from './storage';
import { startTabSync } from './tabSync';

/**
 * Called once at app start (main.tsx), before the first render: restores
 * the saved diagram, then autosaves (and syncs with other open tabs) for
 * the lifetime of the page. Doing it
 * here rather than in an editor effect means navigating between the landing
 * page and the editor never reloads storage over the in-memory document, and
 * editor components stay free of persistence concerns.
 */
export function initPersistence(): () => void {
  const storage = browserStorage();
  documentStore.getState().loadDocument(loadDiagram(storage));
  const stopAutosave = startAutosave({ store: documentStore, storage });
  const stopSync = startTabSync({
    store: documentStore,
    canApply: () => uiStore.getState().editingNodeId === null,
    onApplied: () => {
      uiStore.getState().pruneSelection(documentStore.getState().doc);
      uiStore
        .getState()
        .setNotice({ kind: 'success', message: 'Updated with changes from another tab.' });
    },
  });
  return () => {
    stopAutosave();
    stopSync();
  };
}
