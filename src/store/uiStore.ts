import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { PortSide } from '../geometry/bezier';
import type { Point, Rect } from '../geometry/types';
import type { PortRef } from '../model/hitTest';
import type { DiagramDoc, Id } from '../model/types';

/** A connection being dragged out of a port. */
export interface ConnectionDraft {
  source: Id;
  sourcePort: PortSide;
  /** Pointer position in world coordinates. */
  pointer: Point;
  /** The port the pointer is close enough to snap to, if any. */
  target: PortRef | null;
}

export interface Notice {
  kind: 'success' | 'error';
  message: string;
}

/** Transient editor state: not undoable, not saved. */
export interface UiStore {
  selectedNodeIds: ReadonlySet<Id>;
  selectedEdgeIds: ReadonlySet<Id>;
  snapToGrid: boolean;
  /** Space is held down: left-drag pans instead of acting on what's under the pointer. */
  spaceHeld: boolean;
  /** Node whose label is being edited inline. */
  editingNodeId: Id | null;
  connection: ConnectionDraft | null;
  /** Marquee rectangle in world coordinates while dragging one. */
  marquee: Rect | null;
  shortcutsOpen: boolean;
  /** The "Clear canvas?" confirmation is showing. */
  clearConfirmOpen: boolean;
  /** Message shown in the notice area (import results, export failures). */
  notice: Notice | null;
  templatesOpen: boolean;
  widgetMenuOpen: boolean;
  /**
   * Nodes and edges playing their entrance animation, with a start delay in
   * ms (staggered so a template "builds itself"). Cleared after it finishes.
   */
  entering: ReadonlyMap<Id, number>;

  /** Replaces the whole selection. */
  setSelection: (nodeIds: Iterable<Id>, edgeIds?: Iterable<Id>) => void;
  /** Selects only these nodes (and no edges). */
  selectOnly: (ids: Iterable<Id>) => void;
  toggleNode: (id: Id) => void;
  toggleEdge: (id: Id) => void;
  clearSelection: () => void;
  /** Drops selected ids that no longer exist (after undo, redo or delete). */
  pruneSelection: (doc: DiagramDoc) => void;
  toggleSnap: () => void;
  setSpaceHeld: (held: boolean) => void;
  startEditing: (id: Id) => void;
  stopEditing: () => void;
  setConnection: (connection: ConnectionDraft | null) => void;
  setMarquee: (marquee: Rect | null) => void;
  setShortcutsOpen: (open: boolean) => void;
  setClearConfirmOpen: (open: boolean) => void;
  setNotice: (notice: Notice | null) => void;
  setTemplatesOpen: (open: boolean) => void;
  setWidgetMenuOpen: (open: boolean) => void;
  setEntering: (entering: ReadonlyMap<Id, number>) => void;
}

const EMPTY: ReadonlySet<Id> = new Set();

function toggled(set: ReadonlySet<Id>, id: Id): ReadonlySet<Id> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function createUiStore() {
  return createStore<UiStore>()((set, get) => ({
    selectedNodeIds: EMPTY,
    selectedEdgeIds: EMPTY,
    snapToGrid: false,
    spaceHeld: false,
    editingNodeId: null,
    connection: null,
    marquee: null,
    shortcutsOpen: false,
    clearConfirmOpen: false,
    notice: null,
    templatesOpen: false,
    widgetMenuOpen: false,
    entering: new Map(),

    setSelection(nodeIds, edgeIds = []) {
      set({ selectedNodeIds: new Set(nodeIds), selectedEdgeIds: new Set(edgeIds) });
    },

    selectOnly(ids) {
      get().setSelection(ids);
    },

    toggleNode(id) {
      set(({ selectedNodeIds }) => ({ selectedNodeIds: toggled(selectedNodeIds, id) }));
    },

    toggleEdge(id) {
      set(({ selectedEdgeIds }) => ({ selectedEdgeIds: toggled(selectedEdgeIds, id) }));
    },

    clearSelection() {
      const { selectedNodeIds, selectedEdgeIds } = get();
      if (selectedNodeIds.size === 0 && selectedEdgeIds.size === 0) return;
      set({ selectedNodeIds: EMPTY, selectedEdgeIds: EMPTY });
    },

    pruneSelection(doc) {
      const { selectedNodeIds, selectedEdgeIds, editingNodeId } = get();
      const nodes = [...selectedNodeIds].filter((id) => id in doc.nodes);
      const edges = [...selectedEdgeIds].filter((id) => id in doc.edges);
      if (nodes.length !== selectedNodeIds.size || edges.length !== selectedEdgeIds.size) {
        set({ selectedNodeIds: new Set(nodes), selectedEdgeIds: new Set(edges) });
      }
      if (editingNodeId !== null && !(editingNodeId in doc.nodes)) set({ editingNodeId: null });
    },

    toggleSnap() {
      set(({ snapToGrid }) => ({ snapToGrid: !snapToGrid }));
    },

    setSpaceHeld(held) {
      if (get().spaceHeld !== held) set({ spaceHeld: held });
    },

    startEditing(id) {
      set({ editingNodeId: id });
    },

    stopEditing() {
      if (get().editingNodeId !== null) set({ editingNodeId: null });
    },

    setConnection(connection) {
      set({ connection });
    },

    setMarquee(marquee) {
      set({ marquee });
    },

    setShortcutsOpen(open) {
      set({ shortcutsOpen: open });
    },

    setClearConfirmOpen(open) {
      set({ clearConfirmOpen: open });
    },

    setNotice(notice) {
      set({ notice });
    },

    setTemplatesOpen(open) {
      set({ templatesOpen: open });
    },

    setWidgetMenuOpen(open) {
      set({ widgetMenuOpen: open });
    },

    setEntering(entering) {
      set({ entering });
    },
  }));
}

export const uiStore = createUiStore();

export function useUiStore<T>(selector: (state: UiStore) => T): T {
  return useStore(uiStore, selector);
}
