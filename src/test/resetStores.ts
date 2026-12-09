import { IDENTITY_VIEWPORT } from '../geometry/transform';
import { createEmptyDoc } from '../model/doc';
import { playbackStore } from '../editor/studio/playbackStore';
import { finishTidyUp } from '../editor/studio/tidyUp';
import { documentStore } from '../store/documentStore';
import { flowTimeline, widgetRuntime } from '../widgets/instance';
import { uiStore } from '../store/uiStore';
import { viewportStore } from '../store/viewportStore';

/** The app uses module-level stores; component tests reset them between cases. */
export function resetStores(): void {
  finishTidyUp();
  widgetRuntime.reset();
  flowTimeline.reset();
  playbackStore.getState().stop();
  documentStore.getState().loadDocument(createEmptyDoc());
  viewportStore.setState({ viewport: IDENTITY_VIEWPORT, canvasSize: { width: 800, height: 600 } });
  uiStore.setState({
    selectedNodeIds: new Set(),
    selectedEdgeIds: new Set(),
    snapToGrid: false,
    spaceHeld: false,
    editingNodeId: null,
    connection: null,
    marquee: null,
    shortcutsOpen: false,
    clearConfirmOpen: false,
    notice: null,
    templatesOpen: false,
    widgetMenuOpen: false,
    entering: new Map(),
  });
}
