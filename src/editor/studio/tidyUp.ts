import { fitRectInViewport, unionRects } from '../../geometry/bounds';
import type { Point, Viewport } from '../../geometry/types';
import { animate, lerp, prefersReducedMotion } from '../../lib/animate';
import { layeredLayout, type LayoutDirection } from '../../layout/layered';
import type { Id } from '../../model/types';
import { documentStore } from '../../store/documentStore';
import { viewportStore } from '../../store/viewportStore';
import { chromeInsets } from '../ui/chromeInsets';

export const TIDY_DURATION_MS = 650;

let finishRunning: (() => void) | null = null;

/**
 * Ends a running tidy-up animation immediately (jumping to the final layout
 * and committing it). Called before any user gesture or shortcut, so a drag
 * or an undo can never interleave with a half-finished layout transaction.
 */
export function finishTidyUp(): void {
  finishRunning?.();
}

/**
 * Auto-lays out the whole diagram and animates nodes (and the view) to the
 * result. The whole move, including re-attached ports, is one transaction
 * and therefore one undo step. With reduced motion, it applies instantly.
 */
export function tidyUp(direction: LayoutDirection = 'LR'): boolean {
  finishTidyUp();
  const store = documentStore.getState();
  const { doc } = store;
  if (doc.nodeOrder.length === 0) return false;

  const { positions, ports } = layeredLayout(doc, { direction });
  const from = new Map<Id, Point>();
  for (const id of doc.nodeOrder) {
    const node = doc.nodes[id];
    if (node) from.set(id, { x: node.x, y: node.y });
  }

  const finalRects = [...positions].map(([id, p]) => ({
    ...p,
    width: doc.nodes[id]?.width ?? 0,
    height: doc.nodes[id]?.height ?? 0,
  }));
  const bounds = unionRects(finalRects);
  const { viewport: startView, canvasSize } = viewportStore.getState();
  const endView: Viewport = bounds
    ? fitRectInViewport(bounds, canvasSize, { padding: 48, insets: chromeInsets(canvasSize) })
    : startView;

  store.beginTransaction();
  store.setEdgePorts(ports);

  const frame = (t: number) => {
    const next = new Map<Id, Point>();
    for (const [id, target] of positions) {
      const start = from.get(id) ?? target;
      next.set(id, { x: lerp(start.x, target.x, t), y: lerp(start.y, target.y, t) });
    }
    documentStore.getState().setNodePositions(next);
    viewportStore.getState().setViewport({
      x: lerp(startView.x, endView.x, t),
      y: lerp(startView.y, endView.y, t),
      zoom: lerp(startView.zoom, endView.zoom, t),
    });
  };
  const commit = () => {
    finishRunning = null;
    documentStore.getState().commitTransaction();
  };

  if (prefersReducedMotion() || canvasSize.width === 0) {
    frame(1);
    commit();
    return true;
  }
  finishRunning = animate({ duration: TIDY_DURATION_MS, onFrame: frame, onComplete: commit });
  return true;
}
