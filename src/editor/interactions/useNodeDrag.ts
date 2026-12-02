import { useCallback, type PointerEvent as ReactPointerEvent } from 'react';
import { snapToGrid } from '../../geometry/snap';
import type { Point } from '../../geometry/types';
import type { Id } from '../../model/types';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { trackPointer, type PointerTarget } from './trackPointer';

/**
 * Computes the positions of every dragged node for a pointer delta.
 *
 * With snapping on, only the grabbed node's top-left is snapped and the same
 * adjusted delta is applied to the others, so a multi-selection keeps its
 * exact relative layout instead of each node jumping to its own grid point.
 */
export function dragPositions(
  starts: ReadonlyMap<Id, Point>,
  grabbedId: Id,
  worldDelta: Point,
  snap: boolean,
): Map<Id, Point> {
  let { x: dx, y: dy } = worldDelta;
  const anchor = starts.get(grabbedId);
  if (snap && anchor) {
    dx = snapToGrid(anchor.x + dx) - anchor.x;
    dy = snapToGrid(anchor.y + dy) - anchor.y;
  }
  const positions = new Map<Id, Point>();
  for (const [id, start] of starts) positions.set(id, { x: start.x + dx, y: start.y + dy });
  return positions;
}

/**
 * Pointer-down handler that drags the node (and the rest of the selection
 * with it). The whole gesture is one store transaction, so it becomes one
 * undo step. Escape during the drag puts everything back.
 *
 * Reads stores with getState() instead of subscribing: the handler needs the
 * latest values at event time, and subscribing would re-render on every move.
 */
export function useNodeDrag(id: Id) {
  return useCallback(
    (event: ReactPointerEvent<PointerTarget>) => {
      if (event.button !== 0 || uiStore.getState().spaceHeld) return; // let the canvas pan
      event.stopPropagation();

      const ui = uiStore.getState();
      if (event.shiftKey) {
        // Shift+click toggles; if that deselected the node, there's nothing to drag.
        ui.toggleNode(id);
        if (!uiStore.getState().selectedNodeIds.has(id)) return;
      } else if (!ui.selectedNodeIds.has(id)) {
        ui.selectOnly([id]);
      }

      const { doc } = documentStore.getState();
      const starts = new Map<Id, Point>();
      for (const selectedId of uiStore.getState().selectedNodeIds) {
        const node = doc.nodes[selectedId];
        if (node) starts.set(selectedId, { x: node.x, y: node.y });
      }
      const origin = { x: event.clientX, y: event.clientY };
      const store = documentStore.getState();
      store.beginTransaction();

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return;
        e.preventDefault(); // handled: the global Escape (clear selection) should skip it
        stop();
        window.removeEventListener('keydown', onKeyDown, { capture: true });
        documentStore.getState().cancelTransaction();
      };

      const stop = trackPointer(event.currentTarget, event.pointerId, {
        onMove(e) {
          const { zoom } = viewportStore.getState().viewport;
          const delta = { x: (e.clientX - origin.x) / zoom, y: (e.clientY - origin.y) / zoom };
          const positions = dragPositions(starts, id, delta, uiStore.getState().snapToGrid);
          documentStore.getState().setNodePositions(positions);
        },
        onEnd(_e, cancelled) {
          window.removeEventListener('keydown', onKeyDown, { capture: true });
          if (cancelled) documentStore.getState().cancelTransaction();
          else documentStore.getState().commitTransaction();
        },
      });
      // Capture phase so this runs before the editor's global Escape handler.
      window.addEventListener('keydown', onKeyDown, { capture: true });
    },
    [id],
  );
}
