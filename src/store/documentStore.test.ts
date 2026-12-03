import { describe, expect, it } from 'vitest';
import { HISTORY_LIMIT } from './history';
import { createTestStore, getNode } from './testUtils';

function storeWithTwoNodes() {
  const store = createTestStore();
  const { addNode } = store.getState();
  const a = addNode({ center: { x: 0, y: 0 } });
  const b = addNode({ center: { x: 400, y: 0 } });
  return { store, a, b };
}

describe('addNode', () => {
  it('creates a node centred on the given point with default size and style', () => {
    const store = createTestStore();
    const id = store.getState().addNode({ center: { x: 100, y: 50 } });
    expect(getNode(store, id)).toEqual({
      id,
      x: 20,
      y: 18,
      width: 160,
      height: 64,
      label: 'New node',
      shape: 'rounded',
      fill: 'white',
    });
  });

  it('draws new nodes on top of existing ones', () => {
    const { store, a, b } = storeWithTwoNodes();
    expect(store.getState().doc.nodeOrder).toEqual([a, b]);
  });
});

describe('updateNodes', () => {
  it('changes properties of several nodes in one undo step', () => {
    const { store, a, b } = storeWithTwoNodes();
    const before = store.getState().past.length;
    store.getState().updateNodes([a, b], { fill: 'blue', shape: 'diamond' });
    expect(getNode(store, a).fill).toBe('blue');
    expect(getNode(store, b).shape).toBe('diamond');
    expect(store.getState().past.length).toBe(before + 1);
  });

  it('adds no undo step when nothing actually changes', () => {
    const { store, a } = storeWithTwoNodes();
    const before = store.getState().past.length;
    store.getState().updateNodes([a], { fill: 'white' });
    expect(store.getState().past.length).toBe(before);
  });
});

describe('moving nodes', () => {
  it('moveNodes shifts only the listed nodes by the delta', () => {
    const { store, a, b } = storeWithTwoNodes();
    store.getState().moveNodes([a], { x: 10, y: -5 });
    expect(getNode(store, a)).toMatchObject({ x: -70, y: -37 });
    expect(getNode(store, b)).toMatchObject({ x: 320, y: -32 });
  });

  it('setNodePositions places nodes at absolute positions', () => {
    const { store, a } = storeWithTwoNodes();
    store.getState().setNodePositions(new Map([[a, { x: 32, y: 48 }]]));
    expect(getNode(store, a)).toMatchObject({ x: 32, y: 48 });
  });

  it('keeps unchanged nodes as the same objects so their components can skip re-rendering', () => {
    const { store, a, b } = storeWithTwoNodes();
    const nodeB = getNode(store, b);
    store.getState().moveNodes([a], { x: 1, y: 0 });
    expect(getNode(store, b)).toBe(nodeB);
    store.getState().undo();
    expect(getNode(store, b)).toBe(nodeB);
  });
});

describe('connect', () => {
  it('creates an edge between two nodes', () => {
    const { store, a, b } = storeWithTwoNodes();
    const id = store
      .getState()
      .connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    expect(id).not.toBeNull();
    expect(Object.values(store.getState().doc.edges)).toEqual([
      { id, source: a, sourcePort: 'right', target: b, targetPort: 'left' },
    ]);
  });

  it('refuses to connect a node to itself', () => {
    const { store, a } = storeWithTwoNodes();
    expect(
      store.getState().connect({ source: a, sourcePort: 'top', target: a, targetPort: 'left' }),
    ).toBeNull();
    expect(store.getState().doc.edges).toEqual({});
  });

  it('refuses a second edge between the same nodes in the same direction', () => {
    const { store, a, b } = storeWithTwoNodes();
    const { connect } = store.getState();
    connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    expect(connect({ source: a, sourcePort: 'bottom', target: b, targetPort: 'top' })).toBeNull();
    expect(Object.keys(store.getState().doc.edges)).toHaveLength(1);
  });

  it('allows an edge in the opposite direction', () => {
    const { store, a, b } = storeWithTwoNodes();
    const { connect } = store.getState();
    connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    expect(
      connect({ source: b, sourcePort: 'left', target: a, targetPort: 'right' }),
    ).not.toBeNull();
  });

  it('refuses to connect to a node that does not exist', () => {
    const { store, a } = storeWithTwoNodes();
    expect(
      store
        .getState()
        .connect({ source: a, sourcePort: 'top', target: 'ghost', targetPort: 'top' }),
    ).toBeNull();
  });
});

describe('reverseEdges', () => {
  it('swaps source and target (and their ports) as one undo step', () => {
    const { store, a, b } = storeWithTwoNodes();
    const id = store
      .getState()
      .connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    const before = store.getState().past.length;
    store.getState().reverseEdges(id ? [id] : []);
    expect(store.getState().doc.edges[id ?? '']).toMatchObject({
      source: b,
      sourcePort: 'left',
      target: a,
      targetPort: 'right',
    });
    expect(store.getState().past).toHaveLength(before + 1);
  });

  it('skips an edge whose reverse already exists, so no duplicate is created', () => {
    const { store, a, b } = storeWithTwoNodes();
    const { connect } = store.getState();
    const ab = connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    connect({ source: b, sourcePort: 'left', target: a, targetPort: 'right' });
    store.getState().reverseEdges(ab ? [ab] : []);
    expect(store.getState().doc.edges[ab ?? '']).toMatchObject({ source: a, target: b });
  });
});

describe('setEdgePorts', () => {
  it('re-attaches edges to new ports in one undo step', () => {
    const { store, a, b } = storeWithTwoNodes();
    const id =
      store.getState().connect({ source: a, sourcePort: 'top', target: b, targetPort: 'top' }) ??
      '';
    store.getState().setEdgePorts(new Map([[id, { sourcePort: 'right', targetPort: 'left' }]]));
    expect(store.getState().doc.edges[id]).toMatchObject({
      sourcePort: 'right',
      targetPort: 'left',
    });
    store.getState().undo();
    expect(store.getState().doc.edges[id]).toMatchObject({ sourcePort: 'top', targetPort: 'top' });
  });
});

describe('insertDocument', () => {
  it('adds a copy of another document with fresh ids, offset, as one undo step', () => {
    const { store, a, b } = storeWithTwoNodes();
    const source = createTestStore();
    const x = source.getState().addNode({ center: { x: 80, y: 32 }, label: 'X' });
    const y = source.getState().addNode({ center: { x: 480, y: 32 }, label: 'Y' });
    source.getState().connect({ source: x, sourcePort: 'right', target: y, targetPort: 'left' });

    const before = store.getState().past.length;
    const inserted = store.getState().insertDocument(source.getState().doc, { x: 1000, y: 500 });
    const { doc } = store.getState();
    expect(inserted.nodeIds).toHaveLength(2);
    expect(inserted.nodeIds).not.toContain(a);
    expect(doc.nodeOrder).toEqual([a, b, ...inserted.nodeIds]);
    expect(doc.nodes[inserted.nodeIds[0] ?? '']).toMatchObject({ label: 'X', x: 1000, y: 500 });
    expect(Object.values(doc.edges)).toContainEqual(
      expect.objectContaining({ source: inserted.nodeIds[0], target: inserted.nodeIds[1] }),
    );
    expect(store.getState().past).toHaveLength(before + 1);
  });
});

describe('deleteElements', () => {
  it('removes a node together with every edge attached to it', () => {
    const { store, a, b } = storeWithTwoNodes();
    const c = store.getState().addNode({ center: { x: 800, y: 0 } });
    const { connect } = store.getState();
    connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    const bc = connect({ source: b, sourcePort: 'right', target: c, targetPort: 'left' });
    store.getState().deleteElements({ nodeIds: [a] });
    const { doc } = store.getState();
    expect(Object.keys(doc.nodes)).toEqual([b, c]);
    expect(doc.nodeOrder).toEqual([b, c]);
    expect(Object.keys(doc.edges)).toEqual([bc]);
  });

  it('removes a selected edge but keeps its nodes', () => {
    const { store, a, b } = storeWithTwoNodes();
    const edge = store
      .getState()
      .connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    store.getState().deleteElements({ edgeIds: edge ? [edge] : [] });
    expect(store.getState().doc.edges).toEqual({});
    expect(Object.keys(store.getState().doc.nodes)).toEqual([a, b]);
  });

  it('deletes nodes and their edges in a single undo step', () => {
    const { store, a, b } = storeWithTwoNodes();
    store.getState().connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    const snapshot = store.getState().doc;
    store.getState().deleteElements({ nodeIds: [a, b] });
    store.getState().undo();
    expect(store.getState().doc).toEqual(snapshot);
  });

  it('does nothing for an empty or unknown selection', () => {
    const { store } = storeWithTwoNodes();
    const before = store.getState().past.length;
    store.getState().deleteElements({ nodeIds: ['ghost'] });
    expect(store.getState().past.length).toBe(before);
  });
});

describe('duplicateNodes', () => {
  it('copies nodes 24px down and to the right with new ids', () => {
    const { store, a } = storeWithTwoNodes();
    const [copy] = store.getState().duplicateNodes([a]);
    expect(copy).toBeDefined();
    const original = getNode(store, a);
    expect(getNode(store, copy ?? '')).toEqual({
      ...original,
      id: copy,
      x: original.x + 24,
      y: original.y + 24,
    });
  });

  it('duplicates edges between duplicated nodes, but not edges to other nodes', () => {
    const { store, a, b } = storeWithTwoNodes();
    const c = store.getState().addNode({ center: { x: 800, y: 0 } });
    const { connect } = store.getState();
    connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
    connect({ source: b, sourcePort: 'right', target: c, targetPort: 'left' });

    const [copyA, copyB] = store.getState().duplicateNodes([a, b]);
    const edges = Object.values(store.getState().doc.edges);
    expect(edges).toHaveLength(3);
    expect(edges).toContainEqual(
      expect.objectContaining({
        source: copyA,
        target: copyB,
        sourcePort: 'right',
        targetPort: 'left',
      }),
    );
    expect(edges.filter((e) => e.target === c)).toHaveLength(1);
  });

  it('returns copies in stacking order and places them on top', () => {
    const { store, a, b } = storeWithTwoNodes();
    const copies = store.getState().duplicateNodes([b, a]);
    expect(store.getState().doc.nodeOrder).toEqual([a, b, ...copies]);
    expect(getNode(store, copies[0] ?? '').x).toBe(getNode(store, a).x + 24);
  });

  it('returns an empty list when no listed node exists', () => {
    const { store } = storeWithTwoNodes();
    expect(store.getState().duplicateNodes(['ghost'])).toEqual([]);
  });
});

describe('undo and redo', () => {
  it('undo restores the previous document and redo re-applies the change', () => {
    const store = createTestStore();
    const empty = store.getState().doc;
    store.getState().addNode({ center: { x: 0, y: 0 } });
    const withNode = store.getState().doc;

    store.getState().undo();
    expect(store.getState().doc).toEqual(empty);
    store.getState().redo();
    expect(store.getState().doc).toEqual(withNode);
  });

  it('steps back through several changes in reverse order', () => {
    const { store, a } = storeWithTwoNodes();
    store.getState().moveNodes([a], { x: 100, y: 0 });
    store.getState().updateNodes([a], { label: 'Start' });

    store.getState().undo();
    expect(getNode(store, a)).toMatchObject({ label: 'New node', x: 20 });
    store.getState().undo();
    expect(getNode(store, a).x).toBe(-80);
  });

  it('clears the redo stack when a new change is made after undo', () => {
    const { store, a } = storeWithTwoNodes();
    store.getState().undo();
    expect(store.getState().future).toHaveLength(1);
    store.getState().moveNodes([a], { x: 1, y: 1 });
    expect(store.getState().future).toHaveLength(0);
  });

  it('does nothing when there is nothing to undo or redo', () => {
    const store = createTestStore();
    const state = store.getState();
    state.undo();
    state.redo();
    expect(store.getState().doc).toBe(state.doc);
  });

  it(`keeps at most ${HISTORY_LIMIT} undo steps`, () => {
    const { store, a } = storeWithTwoNodes();
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) store.getState().moveNodes([a], { x: 1, y: 0 });
    expect(store.getState().past).toHaveLength(HISTORY_LIMIT);
  });
});

describe('loadDocument', () => {
  it('replaces the document and clears history', () => {
    const { store } = storeWithTwoNodes();
    const fresh = createTestStore().getState().doc;
    store.getState().loadDocument(fresh);
    expect(store.getState().doc).toEqual(fresh);
    expect(store.getState().past).toHaveLength(0);
    expect(store.getState().future).toHaveLength(0);
  });
});

describe('widgets in the document', () => {
  it('adds a widget node and edits its configuration as one undo step each', () => {
    const store = createTestStore();
    const id = store.getState().addNode({
      center: { x: 0, y: 0 },
      label: 'Tax',
      widget: { type: 'script', code: 'return input;' },
    });
    expect(getNode(store, id).widget).toEqual({ type: 'script', code: 'return input;' });

    const before = store.getState().past.length;
    store.getState().updateWidget(id, { code: 'return input * 1.18;' });
    expect(getNode(store, id).widget?.code).toBe('return input * 1.18;');
    expect(store.getState().past).toHaveLength(before + 1);
    store.getState().undo();
    expect(getNode(store, id).widget?.code).toBe('return input;');
  });

  it('updates only widget nodes, leaving plain nodes alone', () => {
    const store = createTestStore();
    const plain = store.getState().addNode({ center: { x: 0, y: 0 } });
    const widget = store
      .getState()
      .addNode({ center: { x: 0, y: 0 }, widget: { type: 'display' } });
    store.getState().updateWidget(widget, { display: 'json' });
    store.getState().updateWidget(plain, { display: 'json' });
    expect(getNode(store, widget).widget).toEqual({ type: 'display', display: 'json' });
    expect(getNode(store, plain).widget).toBeUndefined();
  });
});
