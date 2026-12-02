import { fitRectInViewport, unionRects } from '../geometry/bounds';
import { animate, lerp, prefersReducedMotion } from '../lib/animate';
import { docContentBounds, nodeRect } from '../model/doc';
import type { Id } from '../model/types';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { viewportStore } from '../store/viewportStore';
import { finishTidyUp } from '../editor/studio/tidyUp';
import { chromeInsets } from '../editor/ui/chromeInsets';
import { buildTemplate, type TemplateSpec } from './templates';

/** Gap between existing content and an inserted template. */
export const INSERT_GAP = 160;
const NODE_STAGGER_MS = 70;
const EDGE_DELAY_MS = 180;
const ENTRANCE_MS = 520;

let clearTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Adds a template to the diagram as one undo step: to the right of existing
 * content (top-aligned), or at the origin on an empty canvas. The new nodes
 * are selected, the view glides to frame them, and they "build themselves":
 * nodes pop in staggered along the flow, then edges draw in.
 */
export function insertTemplate(spec: TemplateSpec): { nodeIds: Id[]; edgeIds: Id[] } {
  finishTidyUp();
  const template = buildTemplate(spec);
  const existing = docContentBounds(documentStore.getState().doc);
  const templateBounds = docContentBounds(template);
  const offset =
    existing && templateBounds
      ? {
          x: existing.x + existing.width + INSERT_GAP - templateBounds.x,
          y: existing.y - templateBounds.y,
        }
      : { x: 0, y: 0 };

  const inserted = documentStore.getState().insertDocument(template, offset);
  const { doc } = documentStore.getState();
  uiStore.getState().selectOnly(inserted.nodeIds);

  // Stagger by position along the flow so it reads as being built in order.
  const horizontal = spec.direction === 'LR';
  const ordered = [...inserted.nodeIds].sort((a, b) => {
    const na = doc.nodes[a];
    const nb = doc.nodes[b];
    if (!na || !nb) return 0;
    return horizontal ? na.x - nb.x || na.y - nb.y : na.y - nb.y || na.x - nb.x;
  });
  const entering = new Map<Id, number>();
  ordered.forEach((id, i) => entering.set(id, i * NODE_STAGGER_MS));
  const nodeDelay = (id: Id) => entering.get(id) ?? 0;
  for (const id of inserted.edgeIds) {
    const edge = doc.edges[id];
    if (edge)
      entering.set(id, Math.max(nodeDelay(edge.source), nodeDelay(edge.target)) + EDGE_DELAY_MS);
  }
  uiStore.getState().setEntering(entering);
  clearTimeout(clearTimer);
  clearTimer = setTimeout(
    () => {
      uiStore.getState().setEntering(new Map());
    },
    Math.max(0, ...entering.values()) + ENTRANCE_MS + 100,
  );

  // Glide the view to frame the inserted template.
  const rects = inserted.nodeIds
    .map((id) => doc.nodes[id])
    .filter((n) => n !== undefined)
    .map(nodeRect);
  const bounds = unionRects(rects);
  const { viewport: from, canvasSize } = viewportStore.getState();
  if (bounds && canvasSize.width > 0) {
    const to = fitRectInViewport(bounds, canvasSize, {
      padding: 48,
      insets: chromeInsets(canvasSize),
    });
    const frame = (t: number) => {
      viewportStore.getState().setViewport({
        x: lerp(from.x, to.x, t),
        y: lerp(from.y, to.y, t),
        zoom: lerp(from.zoom, to.zoom, t),
      });
    };
    if (prefersReducedMotion()) frame(1);
    else animate({ duration: 550, onFrame: frame });
  }
  return inserted;
}
