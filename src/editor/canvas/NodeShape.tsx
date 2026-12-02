import { shapeGeometry } from '../../model/shapeGeometry';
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
  const geometry = shapeGeometry(shape, width, height);
  switch (geometry.kind) {
    case 'rect':
      return (
        <rect
          width={geometry.width}
          height={geometry.height}
          rx={geometry.rx || undefined}
          {...paint}
        />
      );
    case 'ellipse':
      return (
        <ellipse cx={geometry.cx} cy={geometry.cy} rx={geometry.rx} ry={geometry.ry} {...paint} />
      );
    case 'polygon':
      return <polygon points={geometry.points} strokeLinejoin="round" {...paint} />;
  }
}
