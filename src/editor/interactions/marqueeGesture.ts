import type { PointerEvent as ReactPointerEvent } from 'react';
import { rectFromPoints } from '../../geometry/bounds';
import { screenToWorld } from '../../geometry/transform';
import type { Point } from '../../geometry/types';
import { nodesIntersecting } from '../../model/hitTest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { clientToCanvas } from '../canvas/canvasPoint';
import { trackPointer, type PointerTarget } from './trackPointer';

/** Movement (screen px) below which a press on empty space counts as a click, not a marquee. */
export const MARQUEE_THRESHOLD = 3;

/**
 * Left-drag on empty space: draws a selection rectangle and selects every
 * node it touches, updating live. With Shift, the hits are added to the
 * selection that existed when the drag began. A press that never moves past
 * the threshold is a click on empty space, which clears the selection
 * (unless Shift is held). Escape restores the original selection.
 */
export function startMarquee(event: ReactPointerEvent<PointerTarget>): void {
  const element = event.currentTarget;
  const additive = event.shiftKey;
  const ui = uiStore.getState();
  const initialNodes = ui.selectedNodeIds;
  const initialEdges = ui.selectedEdgeIds;
  const startScreen = clientToCanvas(element, event.clientX, event.clientY);
  const toWorld = (screen: Point) => screenToWorld(screen, viewportStore.getState().viewport);
  const startWorld = toWorld(startScreen);
  let active = false;

  const restore = () => {
    uiStore.getState().setSelection(initialNodes, initialEdges);
  };

  const finish = () => {
    window.removeEventListener('keydown', onKeyDown, { capture: true });
    uiStore.getState().setMarquee(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    stop();
    finish();
    restore();
  };

  const stop = trackPointer(element, event.pointerId, {
    onMove(e) {
      const screen = clientToCanvas(element, e.clientX, e.clientY);
      if (
        !active &&
        Math.hypot(screen.x - startScreen.x, screen.y - startScreen.y) < MARQUEE_THRESHOLD
      ) {
        return;
      }
      active = true;
      const rect = rectFromPoints(startWorld, toWorld(screen));
      const hits = nodesIntersecting(documentStore.getState().doc, rect);
      uiStore.getState().setMarquee(rect);
      if (additive) uiStore.getState().setSelection([...initialNodes, ...hits], initialEdges);
      else uiStore.getState().setSelection(hits);
    },
    onEnd(_e, cancelled) {
      finish();
      if (cancelled) restore();
      else if (!active && !additive) uiStore.getState().clearSelection();
    },
  });
  window.addEventListener('keydown', onKeyDown, { capture: true });
}
