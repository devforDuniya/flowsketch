import type { Shape } from '../../model/types';

interface NodeShapeProps {
  shape: Shape;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

/** The node outline in local coordinates (0,0 is the node's top-left). */
export function NodeShape({ shape, width, height, ...paint }: NodeShapeProps) {
  switch (shape) {
    case 'rect':
      return <rect width={width} height={height} {...paint} />;
    case 'rounded':
      return <rect width={width} height={height} rx={12} {...paint} />;
    case 'ellipse':
      return <ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} {...paint} />;
    case 'diamond':
      return (
        <polygon
          points={`${width / 2},0 ${width},${height / 2} ${width / 2},${height} 0,${height / 2}`}
          strokeLinejoin="round"
          {...paint}
        />
      );
  }
}
