import { documentStore } from '../store/documentStore';
import { startAutosave } from './autosave';
import { browserStorage, loadDiagram } from './storage';

/**
 * Called once at app start (main.tsx), before the first render: restores
 * the saved diagram, then autosaves for the lifetime of the page. Doing it
 * here rather than in an editor effect means navigating between the landing
 * page and the editor never reloads storage over the in-memory document, and
 * editor components stay free of persistence concerns.
 */
export function initPersistence(): () => void {
  const storage = browserStorage();
  documentStore.getState().loadDocument(loadDiagram(storage));
  return startAutosave({ store: documentStore, storage });
}
