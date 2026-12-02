import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';

/**
 * Editor commands: the operations behind keyboard shortcuts and buttons.
 * They coordinate the document and UI stores (e.g. deleting also clears the
 * selection) so callers don't have to. Each returns whether it did anything,
 * which lets the keyboard handler decide whether to preventDefault().
 */

export function deleteSelection(): boolean {
  const { selectedNodeIds, selectedEdgeIds } = uiStore.getState();
  if (selectedNodeIds.size === 0 && selectedEdgeIds.size === 0) return false;
  documentStore.getState().deleteElements({
    nodeIds: [...selectedNodeIds],
    edgeIds: [...selectedEdgeIds],
  });
  uiStore.getState().clearSelection();
  return true;
}

export function selectAll(): boolean {
  const { doc } = documentStore.getState();
  uiStore.getState().setSelection(doc.nodeOrder, Object.keys(doc.edges));
  return true;
}

/** Duplicates the selected nodes (and edges between them) and selects the copies. */
export function duplicateSelection(): boolean {
  const ids = [...uiStore.getState().selectedNodeIds];
  if (ids.length === 0) return false;
  const copies = documentStore.getState().duplicateNodes(ids);
  if (copies.length > 0) uiStore.getState().selectOnly(copies);
  return copies.length > 0;
}

export function nudgeSelection(dx: number, dy: number): boolean {
  const ids = [...uiStore.getState().selectedNodeIds];
  if (ids.length === 0) return false;
  documentStore.getState().moveNodes(ids, { x: dx, y: dy });
  return true;
}

/** Undo, then drop any selected ids the undo removed. */
export function undo(): boolean {
  documentStore.getState().undo();
  uiStore.getState().pruneSelection(documentStore.getState().doc);
  return true;
}

export function redo(): boolean {
  documentStore.getState().redo();
  uiStore.getState().pruneSelection(documentStore.getState().doc);
  return true;
}

/** Opens the inline label editor when exactly one node is selected (Enter / F2). */
export function renameSelectedNode(): boolean {
  const { selectedNodeIds, startEditing } = uiStore.getState();
  if (selectedNodeIds.size !== 1) return false;
  const [id] = selectedNodeIds;
  if (id === undefined || !(id in documentStore.getState().doc.nodes)) return false;
  startEditing(id);
  return true;
}
