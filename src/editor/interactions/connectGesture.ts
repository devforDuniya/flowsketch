import type { PointerEvent as ReactPointerEvent } from 'react';
import type { PortSide } from '../../geometry/bezier';
import { screenToWorld } from '../../geometry/transform';
import type { Point } from '../../geometry/types';
import { findPortNear } from '../../model/hitTest';
import type { Id } from '../../model/types';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { clientToCanvas } from '../canvas/canvasPoint';
import { trackPointer } from './trackPointer';

/** How close (in screen pixels) the pointer must be to a port to snap to it. */
export const PORT_SNAP_RADIUS = 18;

/**
 * Starts dragging a new edge out of a port. While dragging, the draft in the
 * UI store holds the pointer position and the nearest eligible target port
 * (snapping within PORT_SNAP_RADIUS screen px). Releasing on a port of
 * another node connects them; releasing anywhere else, Escape, or a
 * cancelled pointer discards the draft. Duplicates and self-loops are
 * rejected by the store.
 */
export function startConnection(
  event: ReactPointerEvent<SVGElement>,
  source: Id,
  sourcePort: PortSide,
): void {
  if (event.button !== 0 || uiStore.getState().spaceHeld) return;
  const svg = event.currentTarget.ownerSVGElement;
  if (!svg) return;
  event.stopPropagation(); // don't start a node drag

  const toWorld = (clientX: number, clientY: number): Point =>
    screenToWorld(clientToCanvas(svg, clientX, clientY), viewportStore.getState().viewport);
  const targetAt = (point: Point) =>
    findPortNear(
      documentStore.getState().doc,
      point,
      PORT_SNAP_RADIUS / viewportStore.getState().viewport.zoom,
      source,
    );

  const pointer = toWorld(event.clientX, event.clientY);
  uiStore.getState().setConnection({ source, sourcePort, pointer, target: null });

  const finish = () => {
    window.removeEventListener('keydown', onKeyDown, { capture: true });
    uiStore.getState().setConnection(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault(); // tell later Escape handlers (clear selection) it's been handled
    stop();
    finish();
  };

  const stop = trackPointer(svg, event.pointerId, {
    onMove(e) {
      const point = toWorld(e.clientX, e.clientY);
      uiStore
        .getState()
        .setConnection({ source, sourcePort, pointer: point, target: targetAt(point) });
    },
    onEnd(e, cancelled) {
      const target = cancelled ? null : targetAt(toWorld(e.clientX, e.clientY));
      finish();
      if (!target) return;
      documentStore.getState().connect({
        source,
        sourcePort,
        target: target.nodeId,
        targetPort: target.port,
      });
    },
  });
  // Capture phase so this runs before the editor's global Escape handler.
  window.addEventListener('keydown', onKeyDown, { capture: true });
}
