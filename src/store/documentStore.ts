import {
  applyPatches,
  enablePatches,
  freeze,
  produce,
  produceWithPatches,
  type Draft,
} from 'immer';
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
import type { WidgetSpec } from '../widgets/types';
import { diffDocuments, pushEntry, type HistoryEntry } from './history';

enablePatches();

export interface NewNodeInput {
  /** World point the new node is centred on. */
  center: Point;
  label?: string;
  shape?: Shape;
  fill?: PaletteColor;
  size?: Size;
  /** Makes the node a live widget. */
  widget?: WidgetSpec;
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
  /**
   * The document as it was when the current gesture began, or null when no
   * gesture is in progress. While set, edits update `doc` without recording
   * history; commitTransaction turns the net change into one undo step.
   */
  transactionBase: DiagramDoc | null;
}

export interface DocumentActions {
  /** Adds a node centred on a world point and returns its id. */
  addNode: (input: NewNodeInput) => Id;
  /** Applies the same property changes to every listed node, as one undo step. */
  updateNodes: (ids: readonly Id[], changes: NodeChanges) => void;
  /** Changes a widget's configuration (code, URL, HTML…) as one undo step. Type can't change. */
  updateWidget: (id: Id, changes: Partial<Omit<WidgetSpec, 'type'>>) => void;
  /** Moves nodes by a world-space delta (keyboard nudge). */
  moveNodes: (ids: readonly Id[], delta: Point) => void;
  /** Sets absolute top-left positions (dragging, where the caller computes snapped positions). */
  setNodePositions: (positions: ReadonlyMap<Id, Point>) => void;
  /** Adds an edge. Returns null for self-loops, missing nodes and duplicates. */
  connect: (input: ConnectInput) => Id | null;
  /**
   * Swaps source and target of the given edges, as one undo step. An edge is
   * skipped if its reverse already exists, which would create a duplicate.
   */
  reverseEdges: (ids: readonly Id[]) => void;
  /** Re-attaches edges to different ports (used by auto-layout). */
  setEdgePorts: (ports: ReadonlyMap<Id, { sourcePort: PortSide; targetPort: PortSide }>) => void;
  /**
   * Adds every node and edge of `doc` (e.g. a template) with fresh ids,
   * shifted by `offset`, as one undo step. Returns the new ids.
   */
  insertDocument: (doc: DiagramDoc, offset: Point) => { nodeIds: Id[]; edgeIds: Id[] };
  /** Removes nodes and edges; edges attached to removed nodes go too. */
  deleteElements: (selection: { nodeIds?: readonly Id[]; edgeIds?: readonly Id[] }) => void;
  /** Copies nodes (offset diagonally) and the edges between them. Returns the new node ids. */
  duplicateNodes: (ids: readonly Id[], offset?: number) => Id[];
  /** Swaps in a whole new document as one undo step (JSON import). */
  replaceDocument: (doc: DiagramDoc) => void;
  /** Loads a document without an undo step and clears history (app start, restore). */
  loadDocument: (doc: DiagramDoc) => void;
  /** Starts a gesture (e.g. pointerdown on a node). Ignored if one is already running. */
  beginTransaction: () => void;
  /** Ends the gesture, recording its net change as a single undo step (if anything changed). */
  commitTransaction: () => void;
  /** Ends the gesture and restores the document to how it was when it began (e.g. Escape). */
  cancelTransaction: () => void;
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
      const { doc, transactionBase } = get();
      if (transactionBase) {
        // Mid-gesture: skip patch generation entirely; commit diffs once at the end.
        const next = produce(doc, recipe);
        if (next !== doc) set({ doc: next });
        return;
      }
      const [next, patches, inversePatches] = produceWithPatches(doc, recipe);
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
      transactionBase: null,

      addNode({
        center,
        label = DEFAULT_NODE_LABEL,
        shape = 'rounded',
        fill = 'white',
        size,
        widget,
      }) {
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
            ...(widget ? { widget } : {}),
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

      updateWidget(id, changes) {
        change((d) => {
          const widget = d.nodes[id]?.widget;
          if (!widget) return;
          // `changes` can't contain `type` (its type omits it), so a widget never changes kind.
          // An explicit `undefined` (e.g. { url: undefined }) clears that field.
          const fields = widget as Record<string, unknown>;
          for (const key of Object.keys(changes) as (keyof typeof changes)[]) {
            const value = changes[key];
            if (value === undefined) delete fields[key];
            else fields[key] = value;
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

      reverseEdges(ids) {
        change((d) => {
          for (const id of ids) {
            const edge = d.edges[id];
            if (!edge) continue;
            const reverseExists = Object.values(d.edges).some(
              (other) => other.source === edge.target && other.target === edge.source,
            );
            if (reverseExists) continue;
            [edge.source, edge.target] = [edge.target, edge.source];
            [edge.sourcePort, edge.targetPort] = [edge.targetPort, edge.sourcePort];
          }
        });
      },

      setEdgePorts(ports) {
        change((d) => {
          for (const [id, { sourcePort, targetPort }] of ports) {
            const edge = d.edges[id];
            if (!edge) continue;
            edge.sourcePort = sourcePort;
            edge.targetPort = targetPort;
          }
        });
      },

      insertDocument(source, offset) {
        const nodeIds = new Map(source.nodeOrder.map((id) => [id, createId()]));
        const edgeIds: Id[] = [];
        change((d) => {
          for (const [oldId, newId] of nodeIds) {
            const node = source.nodes[oldId];
            if (!node) continue;
            d.nodes[newId] = { ...node, id: newId, x: node.x + offset.x, y: node.y + offset.y };
            d.nodeOrder.push(newId);
          }
          for (const edge of Object.values(source.edges)) {
            const from = nodeIds.get(edge.source);
            const to = nodeIds.get(edge.target);
            if (from === undefined || to === undefined || from === to) continue;
            const id = createId();
            d.edges[id] = { ...edge, id, source: from, target: to };
            edgeIds.push(id);
          }
        });
        return { nodeIds: [...nodeIds.values()], edgeIds };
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

      replaceDocument(next) {
        const { doc, transactionBase } = get();
        if (transactionBase) return;
        const entry = diffDocuments(doc, next);
        if (!entry) return;
        set((state) => ({
          doc: freeze(next, true),
          past: pushEntry(state.past, entry),
          future: [],
        }));
      },

      loadDocument(doc) {
        set({ doc: freeze(doc, true), past: [], future: [], transactionBase: null });
      },

      beginTransaction() {
        if (get().transactionBase) return;
        set({ transactionBase: get().doc });
      },

      commitTransaction() {
        const { transactionBase: base, doc } = get();
        if (!base) return;
        const entry = diffDocuments(base, doc);
        set((state) =>
          entry
            ? { transactionBase: null, past: pushEntry(state.past, entry), future: [] }
            : { transactionBase: null },
        );
      },

      cancelTransaction() {
        const base = get().transactionBase;
        if (!base) return;
        set({ doc: base, transactionBase: null });
      },

      // Undo/redo are ignored mid-gesture: the stacks describe committed
      // documents, and applying patches under a live drag would corrupt it.
      undo() {
        const { past, future, doc, transactionBase } = get();
        if (transactionBase) return;
        const entry = past.at(-1);
        if (!entry) return;
        set({
          doc: applyPatches(doc, entry.inversePatches),
          past: past.slice(0, -1),
          future: [...future, entry],
        });
      },

      redo() {
        const { past, future, doc, transactionBase } = get();
        if (transactionBase) return;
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

export const selectCanUndo = (state: DocumentState): boolean =>
  state.transactionBase === null && state.past.length > 0;
export const selectCanRedo = (state: DocumentState): boolean =>
  state.transactionBase === null && state.future.length > 0;
