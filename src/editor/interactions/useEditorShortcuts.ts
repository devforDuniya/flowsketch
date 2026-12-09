import { useEffect } from 'react';
import { isInteractiveControl, isTypingTarget } from '../../lib/isTypingTarget';
import { uiStore } from '../../store/uiStore';
import { playbackStore, togglePlayback } from '../studio/playbackStore';
import { finishTidyUp, tidyUp } from '../studio/tidyUp';
import { flowTimeline } from '../../widgets/instance';
import {
  renameSelectedNode,
  deleteSelection,
  duplicateSelection,
  nudgeSelection,
  redo,
  selectAll,
  undo,
} from '../commands';

const NUDGE = 1;
const NUDGE_LARGE = 10;

/** Maps a keydown to a command. Returns true if it handled the event. */
export function handleShortcut(event: KeyboardEvent): boolean {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  // Ctrl on Windows/Linux, Cmd on macOS. Accept both everywhere.
  const mod = event.ctrlKey || event.metaKey;

  if (mod && !event.altKey) {
    if (key === 'z') return event.shiftKey ? redo() : undo();
    if (key === 'y' && event.ctrlKey) return redo();
    if (key === 'a') return selectAll();
    if (key === 'd') return duplicateSelection();
    return false;
  }
  if (mod || event.altKey) return false;

  const step = event.shiftKey ? NUDGE_LARGE : NUDGE;
  switch (key) {
    case 'Delete':
    case 'Backspace':
      return deleteSelection();
    case 'Escape':
      // First Escape stops a playing flow or a timeline replay; the next clears the selection.
      if (playbackStore.getState().schedule) playbackStore.getState().stop();
      else if (flowTimeline.store.getState().replaying) flowTimeline.stopReplay();
      else uiStore.getState().clearSelection();
      return true;
    case 'l':
      return tidyUp(event.shiftKey ? 'TB' : 'LR');
    case 'p':
      return togglePlayback();
    case 'h':
      flowTimeline.setOpen(!flowTimeline.store.getState().open);
      return true;
    case 't':
      uiStore.getState().setTemplatesOpen(true);
      return true;
    case 'w':
      uiStore.getState().setWidgetMenuOpen(!uiStore.getState().widgetMenuOpen);
      return true;
    case 'Enter':
    case 'F2':
      return renameSelectedNode();
    case 'ArrowLeft':
      return nudgeSelection(-step, 0);
    case 'ArrowRight':
      return nudgeSelection(step, 0);
    case 'ArrowUp':
      return nudgeSelection(0, -step);
    case 'ArrowDown':
      return nudgeSelection(0, step);
    case 'g':
      uiStore.getState().toggleSnap();
      return true;
    case '?':
      uiStore.getState().setShortcutsOpen(true);
      return true;
    default:
      return false;
  }
}

/**
 * Global editor shortcuts. They never fire while typing in a field (so a
 * label containing "g" or a Backspace in it is safe), while the shortcuts
 * dialog is open, or for an event a gesture has already handled (e.g.
 * Escape cancelling a drag).
 */
export function useEditorShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      const { shortcutsOpen, templatesOpen, clearConfirmOpen, editingNodeId } = uiStore.getState();
      if (shortcutsOpen || templatesOpen || clearConfirmOpen || editingNodeId !== null) return;
      // Enter and Space activate a focused button or link; leave them be.
      if ((event.key === 'Enter' || event.key === ' ') && isInteractiveControl(event.target))
        return;
      finishTidyUp();
      if (handleShortcut(event)) event.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
