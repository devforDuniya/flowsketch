import type { DiagramNode, Id } from '../model/types';
import { createDocumentStore, type DocumentStoreApi } from './documentStore';

/** A store with predictable ids: id1, id2, … */
export function createTestStore(): DocumentStoreApi {
  let counter = 0;
  return createDocumentStore({ createId: () => `id${++counter}` });
}

export function getNode(store: DocumentStoreApi, id: Id): DiagramNode {
  const node = store.getState().doc.nodes[id];
  if (!node) throw new Error(`Node ${id} not found`);
  return node;
}
