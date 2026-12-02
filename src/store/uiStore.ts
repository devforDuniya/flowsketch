import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { Id } from '../model/types';

/** Transient editor state: not undoable, not saved. */
export interface UiStore {
  selectedNodeIds: ReadonlySet<Id>;
  snapToGrid: boolean;
  /** Space is held down: left-drag pans instead of acting on what's under the pointer. */
  spaceHeld: boolean;
  selectOnly: (ids: Iterable<Id>) => void;
  clearSelection: () => void;
  toggleSnap: () => void;
  setSpaceHeld: (held: boolean) => void;
}

const EMPTY: ReadonlySet<Id> = new Set();

export function createUiStore() {
  return createStore<UiStore>()((set, get) => ({
    selectedNodeIds: EMPTY,
    snapToGrid: false,
    spaceHeld: false,

    selectOnly(ids) {
      set({ selectedNodeIds: new Set(ids) });
    },

    clearSelection() {
      if (get().selectedNodeIds.size > 0) set({ selectedNodeIds: EMPTY });
    },

    toggleSnap() {
      set(({ snapToGrid }) => ({ snapToGrid: !snapToGrid }));
    },

    setSpaceHeld(held) {
      if (get().spaceHeld !== held) set({ spaceHeld: held });
    },
  }));
}

export const uiStore = createUiStore();

export function useUiStore<T>(selector: (state: UiStore) => T): T {
  return useStore(uiStore, selector);
}
