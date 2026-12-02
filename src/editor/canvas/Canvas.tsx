import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { viewportToSvgTransform } from '../../geometry/transform';
import { useUiStore } from '../../store/uiStore';
import { useViewportStore } from '../../store/viewportStore';
import { useCanvasSize } from '../interactions/useCanvasSize';
import { usePanGesture } from '../interactions/usePanGesture';
import { useWheelPanZoom } from '../interactions/useWheelPanZoom';
import { DotGrid } from './DotGrid';

export function Canvas() {
  const svgRef = useRef<SVGSVGElement>(null);
  const viewport = useViewportStore((s) => s.viewport);
  const spaceHeld = useUiStore((s) => s.spaceHeld);
  const { isPanning, startPan } = usePanGesture();

  useCanvasSize(svgRef);
  useWheelPanZoom(svgRef);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    startPan(event);
  };

  // Stops the browser's middle-click autoscroll, which is triggered by mousedown.
  const onMouseDown = (event: MouseEvent<SVGSVGElement>) => {
    if (event.button === 1) event.preventDefault();
  };

  const cursor = isPanning ? 'cursor-grabbing' : spaceHeld ? 'cursor-grab' : 'cursor-default';

  return (
    <svg
      ref={svgRef}
      data-testid="canvas"
      aria-label="Diagram canvas"
      className={`block h-full w-full touch-none select-none ${cursor}`}
      onPointerDown={onPointerDown}
      onMouseDown={onMouseDown}
    >
      <DotGrid />
      <g data-testid="world" transform={viewportToSvgTransform(viewport)} />
    </svg>
  );
}
