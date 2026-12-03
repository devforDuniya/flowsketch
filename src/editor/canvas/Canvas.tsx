import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { snapPoint } from '../../geometry/snap';
import { screenToWorld, viewportToSvgTransform } from '../../geometry/transform';
import { documentStore } from '../../store/documentStore';
import { uiStore, useUiStore } from '../../store/uiStore';
import { viewportStore, useViewportStore } from '../../store/viewportStore';
import { useCanvasSize } from '../interactions/useCanvasSize';
import { startMarquee } from '../interactions/marqueeGesture';
import { usePanGesture } from '../interactions/usePanGesture';
import { useWheelPanZoom } from '../interactions/useWheelPanZoom';
import { ArrowMarkers } from './ArrowMarkers';
import { ConnectionPreview } from './ConnectionPreview';
import { clientToCanvas } from './canvasPoint';
import { DataPulses } from '../../widgets/DataPulses';
import { FlowOverlay } from '../studio/FlowOverlay';
import { finishTidyUp } from '../studio/tidyUp';
import { DotGrid } from './DotGrid';
import { EdgeLayer } from './EdgeLayer';
import { Marquee } from './Marquee';
import { NodeLayer } from './NodeLayer';

export function Canvas() {
  const svgRef = useRef<SVGSVGElement>(null);
  const viewport = useViewportStore((s) => s.viewport);
  const spaceHeld = useUiStore((s) => s.spaceHeld);
  const connecting = useUiStore((s) => s.connection !== null);
  const { isPanning, startPan } = usePanGesture();

  useCanvasSize(svgRef);
  useWheelPanZoom(svgRef);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (startPan(event)) return;
    // A left press that reached the canvas itself landed on empty space.
    if (event.button === 0 && event.target === event.currentTarget) startMarquee(event);
  };

  const onDoubleClick = (event: MouseEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget) return;
    const screen = clientToCanvas(event.currentTarget, event.clientX, event.clientY);
    const world = screenToWorld(screen, viewportStore.getState().viewport);
    const center = uiStore.getState().snapToGrid ? snapPoint(world) : world;
    const id = documentStore.getState().addNode({ center });
    uiStore.getState().selectOnly([id]);
  };

  // Stops the browser's middle-click autoscroll, which is triggered by mousedown.
  const onMouseDown = (event: MouseEvent<SVGSVGElement>) => {
    if (event.button === 1) event.preventDefault();
  };

  const cursor = isPanning
    ? 'cursor-grabbing'
    : spaceHeld
      ? 'cursor-grab'
      : connecting
        ? 'cursor-crosshair'
        : 'cursor-default';

  return (
    <svg
      ref={svgRef}
      data-testid="canvas"
      // An <svg> with a label defaults to role="img", whose children are
      // presentational; screen readers would skip the nodes inside.
      role="group"
      aria-label="Diagram canvas"
      aria-describedby="canvas-help"
      className={`block h-full w-full touch-none select-none ${cursor}`}
      onPointerDown={onPointerDown}
      // Capture phase: finish any running layout animation before a node,
      // port or the canvas handles the press, so gestures never interleave
      // with its transaction.
      onPointerDownCapture={finishTidyUp}
      onMouseDown={onMouseDown}
      onDoubleClick={onDoubleClick}
      data-connecting={connecting || undefined}
    >
      <DotGrid />
      <ArrowMarkers />
      <g data-testid="world" transform={viewportToSvgTransform(viewport)}>
        <EdgeLayer />
        <FlowOverlay />
        <NodeLayer />
        {/* Above nodes: values riding the wires stay readable as they arrive. */}
        <DataPulses />
        <ConnectionPreview />
        <Marquee />
      </g>
    </svg>
  );
}
