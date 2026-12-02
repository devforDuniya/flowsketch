import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { Id } from '../../model/types';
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

/** Starts playback from the selected nodes, or the diagram's natural starting points. */
export function togglePlayback(): boolean {
  const playback = playbackStore.getState();
  if (playback.schedule) {
    playback.stop();
    return true;
  }
  return playback.play([...uiStore.getState().selectedNodeIds]);
}
