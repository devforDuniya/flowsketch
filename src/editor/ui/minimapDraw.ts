import { themeStore } from '../../app/themeStore';
import { portPosition } from '../../geometry/bezier';
import { unionRects } from '../../geometry/bounds';
import {
  minimapFrame,
  viewportWorldRect,
  worldToMinimap,
  type MinimapFrame,
} from '../../geometry/minimap';
import type { Size } from '../../geometry/types';
import { nodeRect } from '../../model/doc';
import { PALETTE, SELECTION_COLOR } from '../../model/palette';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';

/** Drawing for the minimap; kept free of React so it can be reasoned about (and reused) on its own. */

export const MINIMAP_SIZE: Size = { width: 200, height: 136 };

/** The minimap's current world→minimap mapping, from live store state. */
export function currentFrame(): MinimapFrame {
  const { doc } = documentStore.getState();
  const { viewport, canvasSize } = viewportStore.getState();
  // Node bounds only (not exact edge curves): cheap enough to recompute on every redraw.
  const content = unionRects(Object.values(doc.nodes).map(nodeRect));
  return minimapFrame(content, viewportWorldRect(viewport, canvasSize), MINIMAP_SIZE);
}

export function drawMinimap(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): void {
  // Size the backing store in device pixels so lines stay sharp on HiDPI
  // screens, then draw in CSS pixels via the transform.
  const dpr = window.devicePixelRatio || 1;
  const width = Math.round(MINIMAP_SIZE.width * dpr);
  const height = Math.round(MINIMAP_SIZE.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, MINIMAP_SIZE.width, MINIMAP_SIZE.height);

  const { doc } = documentStore.getState();
  const { viewport, canvasSize } = viewportStore.getState();
  const { selectedNodeIds } = uiStore.getState();
  const dark = themeStore.getState().resolved === 'dark';
  const frame = currentFrame();

  context.lineWidth = 1;
  context.strokeStyle = dark ? 'rgba(148, 163, 184, 0.5)' : 'rgba(100, 116, 139, 0.55)';
  context.beginPath();
  for (const edge of Object.values(doc.edges)) {
    const source = doc.nodes[edge.source];
    const target = doc.nodes[edge.target];
    if (!source || !target) continue;
    const a = worldToMinimap(portPosition(nodeRect(source), edge.sourcePort), frame);
    const b = worldToMinimap(portPosition(nodeRect(target), edge.targetPort), frame);
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
  }
  context.stroke();

  for (const id of doc.nodeOrder) {
    const node = doc.nodes[id];
    if (!node) continue;
    const p = worldToMinimap(node, frame);
    // At least 2px so tiny nodes on a zoomed-out map stay visible.
    const w = Math.max(2, node.width * frame.scale);
    const h = Math.max(2, node.height * frame.scale);
    const selected = selectedNodeIds.has(id);
    context.fillStyle = selected ? SELECTION_COLOR : PALETTE[node.fill].fill;
    context.fillRect(p.x, p.y, w, h);
    if (!selected) {
      context.strokeStyle = PALETTE[node.fill].stroke;
      context.strokeRect(p.x + 0.5, p.y + 0.5, Math.max(1, w - 1), Math.max(1, h - 1));
    }
  }

  const view = viewportWorldRect(viewport, canvasSize);
  const v = worldToMinimap(view, frame);
  context.fillStyle = 'rgba(99, 102, 241, 0.12)';
  context.strokeStyle = SELECTION_COLOR;
  context.lineWidth = 1.5;
  context.fillRect(v.x, v.y, view.width * frame.scale, view.height * frame.scale);
  context.strokeRect(v.x, v.y, view.width * frame.scale, view.height * frame.scale);
}
