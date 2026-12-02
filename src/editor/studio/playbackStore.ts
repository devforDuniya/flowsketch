import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { DiagramDoc, Id } from '../../model/types';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { computeFlowSchedule, type FlowSchedule } from './flowSchedule';
import { finishTidyUp } from './tidyUp';

/** How long the highlights linger and fade after the last step. */
export const PLAYBACK_FADE_MS = 900;

export interface PlaybackStore {
  schedule: FlowSchedule | null;
  /** performance.now() when playback started. */
  startedAt: number;
  /** Plays from the given nodes (or the diagram's natural starts). Returns false if there's nothing to play. */
  play: (startIds?: readonly Id[]) => boolean;
  stop: () => void;
}

export const playbackStore = createStore<PlaybackStore>()((set) => ({
  schedule: null,
  startedAt: 0,
  play(startIds = []) {
    finishTidyUp();
    const { doc } = documentStore.getState();
    if (doc.nodeOrder.length === 0) return false;
    set({ schedule: computeFlowSchedule(doc, startIds), startedAt: performance.now() });
    return true;
  },
  stop() {
    set({ schedule: null });
  },
}));

export function usePlaybackStore<T>(selector: (state: PlaybackStore) => T): T {
  return useStore(playbackStore, selector);
}

/**
 * Where playback starts for a selection: the roots of the selected subgraph,
 * i.e. selected nodes with no incoming edge from another selected node.
 * Selecting one node starts there; selecting everything (e.g. right after a
 * template is inserted) starts at the diagram's real entry points instead of
 * lighting every node at once. A selection that is one cycle starts at its
 * first node.
 */
export function playbackStarts(doc: DiagramDoc, selected: ReadonlySet<Id>): Id[] {
  const chosen = doc.nodeOrder.filter((id) => selected.has(id));
  if (chosen.length === 0) return [];
  const fedFromSelection = new Set(
    Object.values(doc.edges)
      .filter((edge) => selected.has(edge.source) && edge.source !== edge.target)
      .map((edge) => edge.target),
  );
  const roots = chosen.filter((id) => !fedFromSelection.has(id));
  return roots.length > 0 ? roots : chosen.slice(0, 1);
}

/** Play/stop toggle used by the rail button and the P shortcut. */
export function togglePlayback(): boolean {
  const playback = playbackStore.getState();
  if (playback.schedule) {
    playback.stop();
    return true;
  }
  const { doc } = documentStore.getState();
  return playback.play(playbackStarts(doc, uiStore.getState().selectedNodeIds));
}
