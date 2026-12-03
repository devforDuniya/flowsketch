import { screenToWorld } from '../geometry/transform';
import type { Id } from '../model/types';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { viewportStore } from '../store/viewportStore';
import { WIDGET_META, type WidgetType } from './types';

let cascade = 0;

/**
 * Adds a widget at the centre of the view (cascading so repeated adds don't
 * stack exactly), selects it so its app is immediately usable, and plays
 * the entrance animation.
 */
export function addWidget(type: WidgetType): Id {
  const meta = WIDGET_META[type];
  const { viewport, canvasSize } = viewportStore.getState();
  const center = screenToWorld({ x: canvasSize.width / 2, y: canvasSize.height / 2 }, viewport);
  const offset = (cascade++ % 6) * 28;
  const id = documentStore.getState().addNode({
    center: { x: center.x + offset, y: center.y + offset },
    label: meta.name,
    size: meta.size,
    widget: { type, ...meta.defaults },
  });
  uiStore.getState().selectOnly([id]);
  uiStore.getState().setEntering(new Map([[id, 0]]));
  setTimeout(() => {
    if (uiStore.getState().entering.has(id)) uiStore.getState().setEntering(new Map());
  }, 700);
  return id;
}
