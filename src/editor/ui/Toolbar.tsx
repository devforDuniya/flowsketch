import { Link } from 'react-router-dom';
import { modKeyLabel } from '../../lib/platform';
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from '../../geometry/zoom';
import { docContentBounds } from '../../model/doc';
import { documentStore, useDocumentStore } from '../../store/documentStore';
import { uiStore, useUiStore } from '../../store/uiStore';
import { viewportStore, useViewportStore } from '../../store/viewportStore';
import { redo, undo } from '../commands';
import { ExportMenu, ImportButton } from './FileControls';
import { GLASS_SURFACE } from './glass';
import { ThemeToggle } from './ThemeToggle';
import {
  ClearIcon,
  FitIcon,
  GuideIcon,
  HomeIcon,
  KeyboardIcon,
  LogoMark,
  RedoIcon,
  ResetZoomIcon,
  SnapIcon,
  UndoIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './icons';
import { ToolbarButton } from './ToolbarButton';

const EPSILON = 1e-9;
const linkFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600';

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-slate-900/10 dark:bg-white/15" />;
}

export function Toolbar() {
  const zoom = useViewportStore((s) => s.viewport.zoom);
  const snapToGrid = useUiStore((s) => s.snapToGrid);
  const hasNodes = useDocumentStore((s) => s.doc.nodeOrder.length > 0);
  const canUndo = useDocumentStore((s) => s.past.length > 0);
  const canRedo = useDocumentStore((s) => s.future.length > 0);
  const mod = modKeyLabel();
  const { zoomBy, resetZoom, fitToContent } = viewportStore.getState();

  return (
    <div className="pointer-events-none flex justify-center sm:absolute sm:inset-x-0 sm:top-0 sm:px-4 sm:pt-3">
      <div
        role="group"
        aria-label="Canvas controls"
        className={`pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-2xl p-1.5 ${GLASS_SURFACE}`}
      >
        <Link
          to="/"
          aria-label="Home"
          title="Back to the FlowSketch home page"
          className={`flex h-9 items-center gap-1.5 rounded-xl pr-2.5 pl-1.5 text-sm font-medium text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10 ${linkFocus}`}
        >
          <LogoMark />
          <HomeIcon />
          <span className="hidden sm:inline">Home</span>
        </Link>
        <Link
          to="/architecture"
          aria-label="How FlowSketch works"
          title="How FlowSketch works (architecture guide)"
          className={`grid size-9 place-items-center rounded-xl text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10 ${linkFocus}`}
        >
          <GuideIcon />
        </Link>
        <Divider />
        <ToolbarButton label="Undo" shortcut={`${mod}+Z`} onClick={undo} disabled={!canUndo}>
          <UndoIcon />
        </ToolbarButton>
        <ToolbarButton label="Redo" shortcut={`${mod}+Shift+Z`} onClick={redo} disabled={!canRedo}>
          <RedoIcon />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Zoom out"
          onClick={() => {
            zoomBy(1 / ZOOM_STEP);
          }}
          disabled={zoom <= MIN_ZOOM + EPSILON}
        >
          <ZoomOutIcon />
        </ToolbarButton>
        <output
          aria-label="Zoom level"
          className="w-14 text-center text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200"
        >
          {Math.round(zoom * 100)}%
        </output>
        <ToolbarButton
          label="Zoom in"
          onClick={() => {
            zoomBy(ZOOM_STEP);
          }}
          disabled={zoom >= MAX_ZOOM - EPSILON}
        >
          <ZoomInIcon />
        </ToolbarButton>
        <ToolbarButton label="Reset zoom to 100%" onClick={resetZoom}>
          <ResetZoomIcon />
        </ToolbarButton>
        <ToolbarButton
          label="Fit to content"
          onClick={() => {
            fitToContent(docContentBounds(documentStore.getState().doc));
          }}
          disabled={!hasNodes}
        >
          <FitIcon />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Snap to grid"
          shortcut="G"
          pressed={snapToGrid}
          onClick={uiStore.getState().toggleSnap}
        >
          <SnapIcon />
        </ToolbarButton>
        <ToolbarButton
          label="Keyboard shortcuts"
          shortcut="?"
          onClick={() => {
            uiStore.getState().setShortcutsOpen(true);
          }}
        >
          <KeyboardIcon />
        </ToolbarButton>
        <ThemeToggle />
        <Divider />
        <ImportButton />
        <ExportMenu />
        <Divider />
        <ToolbarButton
          label="Clear canvas"
          disabled={!hasNodes}
          onClick={() => {
            uiStore.getState().setClearConfirmOpen(true);
          }}
        >
          <ClearIcon />
        </ToolbarButton>
      </div>
    </div>
  );
}
