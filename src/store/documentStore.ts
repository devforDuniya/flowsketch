import { applyPatches, enablePatches, freeze, produceWithPatches, type Draft } from 'immer';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { PortSide } from '../geometry/bezier';
import type { Point, Size } from '../geometry/types';
import {
  createEmptyDoc,
  DEFAULT_NODE_LABEL,
  DEFAULT_NODE_SIZE,
  DUPLICATE_OFFSET,
  edgesTouching,
  hasEdgeBetween,
} from '../model/doc';
import type { PaletteColor } from '../model/palette';
import type { DiagramDoc, DiagramNode, Id, Shape } from '../model/types';
import { pushEntry, type HistoryEntry } from './history';

enablePatches();

export interface NewNodeInput {
  /** World point the new node is centred on. */
  center: Point;
  label?: string;
  shape?: Shape;
  fill?: PaletteColor;
  size?: Size;
}

export type NodeChanges = Partial<
  Pick<DiagramNode, 'label' | 'shape' | 'fill' | 'width' | 'height'>
>;

export interface ConnectInput {
  source: Id;
  sourcePort: PortSide;
  target: Id;
  targetPort: PortSide;
}

export interface DocumentState {
  doc: DiagramDoc;
  /** Undo stack, oldest first. */
  past: HistoryEntry[];
  /** Redo stack; the next step to redo is last. */
  future: HistoryEntry[];
}

export interface DocumentActions {
  /** Adds a node centred on a world point and returns its id. */
  addNode: (input: NewNodeInput) => Id;
  /** Applies the same property changes to every listed node, as one undo step. */
  updateNodes: (ids: readonly Id[], changes: NodeChanges) => void;
  /** Moves nodes by a world-space delta (keyboard nudge). */
  moveNodes: (ids: readonly Id[], delta: Point) => void;
  /** Sets absolute top-left positions (dragging, where the caller computes snapped positions). */
  setNodePositions: (positions: ReadonlyMap<Id, Point>) => void;
  /** Adds an edge. Returns null for self-loops, missing nodes and duplicates. */
  connect: (input: ConnectInput) => Id | null;
  /** Removes nodes and edges; edges attached to removed nodes go too. */
  deleteElements: (selection: { nodeIds?: readonly Id[]; edgeIds?: readonly Id[] }) => void;
  /** Copies nodes (offset diagonally) and the edges between them. Returns the new node ids. */
  duplicateNodes: (ids: readonly Id[], offset?: number) => Id[];
  /** Loads a document without an undo step and clears history (app start, restore). */
  loadDocument: (doc: DiagramDoc) => void;
  undo: () => void;
  redo: () => void;
}

export type DocumentStore = DocumentState & DocumentActions;

export interface DocumentStoreOptions {
  initialDoc?: DiagramDoc;
  /** Injectable for deterministic ids in tests. */
  createId?: () => Id;
}

const defaultCreateId = (): Id => crypto.randomUUID();

export function createDocumentStore({
  initialDoc = createEmptyDoc(),
  createId = defaultCreateId,
}: DocumentStoreOptions = {}) {
  return createStore<DocumentStore>()((set, get) => {
    /**
     * Every undoable edit goes through here. Immer records the forward and
     * inverse patches; a recipe that changes nothing adds no undo step.
     */
    function change(recipe: (draft: Draft<DiagramDoc>) => void): void {
      const [next, patches, inversePatches] = produceWithPatches(get().doc, recipe);
      if (patches.length === 0) return;
      set((state) => ({
        doc: next,
        past: pushEntry(state.past, { patches, inversePatches }),
        future: [],
      }));
    }

    return {
      doc: freeze(initialDoc, true),
      past: [],
      future: [],

      addNode({ center, label = DEFAULT_NODE_LABEL, shape = 'rounded', fill = 'white', size }) {
        const id = createId();
        const { width, height } = size ?? DEFAULT_NODE_SIZE;
        change((d) => {
          d.nodes[id] = {
            id,
            x: center.x - width / 2,
            y: center.y - height / 2,
            width,
            height,
            label,
            shape,
            fill,
          };
          d.nodeOrder.push(id);
        });
        return id;
      },

      updateNodes(ids, changes) {
        change((d) => {
          for (const id of ids) {
            const node = d.nodes[id];
            if (!node) continue;
            if (changes.label !== undefined) node.label = changes.label;
            if (changes.shape !== undefined) node.shape = changes.shape;
            if (changes.fill !== undefined) node.fill = changes.fill;
            if (changes.width !== undefined) node.width = changes.width;
            if (changes.height !== undefined) node.height = changes.height;
          }
        });
      },

      moveNodes(ids, delta) {
        if (delta.x === 0 && delta.y === 0) return;
        change((d) => {
          for (const id of ids) {
            const node = d.nodes[id];
            if (!node) continue;
            node.x += delta.x;
            node.y += delta.y;
          }
        });
      },

      setNodePositions(positions) {
        change((d) => {
          for (const [id, position] of positions) {
            const node = d.nodes[id];
            if (!node) continue;
            node.x = position.x;
            node.y = position.y;
          }
        });
      },

      connect({ source, sourcePort, target, targetPort }) {
        const { doc } = get();
        if (source === target) return null;
        if (!(source in doc.nodes) || !(target in doc.nodes)) return null;
        if (hasEdgeBetween(doc, source, target)) return null;
        const id = createId();
        change((d) => {
          d.edges[id] = { id, source, sourcePort, target, targetPort };
        });
        return id;
      },

      deleteElements({ nodeIds = [], edgeIds = [] }) {
        const { doc } = get();
        const nodes = new Set(nodeIds.filter((id) => id in doc.nodes));
        const edges = new Set([
          ...edgeIds.filter((id) => id in doc.edges),
          ...edgesTouching(doc, nodes),
        ]);
        if (nodes.size === 0 && edges.size === 0) return;
        change((d) => {
          for (const id of edges) delete d.edges[id];
          for (const id of nodes) delete d.nodes[id];
          if (nodes.size > 0) d.nodeOrder = d.nodeOrder.filter((id) => !nodes.has(id));
        });
      },

      duplicateNodes(ids, offset = DUPLICATE_OFFSET) {
        const { doc } = get();
        const requested = new Set(ids);
        // Walk nodeOrder so copies keep the originals' relative stacking.
        const originals = doc.nodeOrder.filter((id) => requested.has(id));
        if (originals.length === 0) return [];
        const copies = new Map(originals.map((id) => [id, createId()]));
        change((d) => {
          for (const [originalId, copyId] of copies) {
            const original = doc.nodes[originalId];
            if (!original) continue;
            d.nodes[copyId] = {
              ...original,
              id: copyId,
              x: original.x + offset,
              y: original.y + offset,
            };
            d.nodeOrder.push(copyId);
          }
          for (const edge of Object.values(doc.edges)) {
            const source = copies.get(edge.source);
            const target = copies.get(edge.target);
            if (source === undefined || target === undefined) continue;
            const edgeId = createId();
            d.edges[edgeId] = { ...edge, id: edgeId, source, target };
          }
        });
        return [...copies.values()];
      },

      loadDocument(doc) {
        set({ doc: freeze(doc, true), past: [], future: [] });
      },

      undo() {
        const { past, future, doc } = get();
        const entry = past.at(-1);
        if (!entry) return;
        set({
          doc: applyPatches(doc, entry.inversePatches),
          past: past.slice(0, -1),
          future: [...future, entry],
        });
      },

      redo() {
        const { past, future, doc } = get();
        const entry = future.at(-1);
        if (!entry) return;
        set({
          doc: applyPatches(doc, entry.patches),
          past: pushEntry(past, entry),
          future: future.slice(0, -1),
        });
      },
    };
  });
}

export type DocumentStoreApi = ReturnType<typeof createDocumentStore>;

/** The app's single document store. Tests create their own with createDocumentStore. */
export const documentStore = createDocumentStore();

export function useDocumentStore<T>(selector: (state: DocumentStore) => T): T {
  return useStore(documentStore, selector);
}

export const selectCanUndo = (state: DocumentState): boolean => state.past.length > 0;
export const selectCanRedo = (state: DocumentState): boolean => state.future.length > 0;
