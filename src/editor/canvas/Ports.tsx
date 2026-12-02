import { SELECTION_COLOR } from '../../model/palette';
import { PORT_SIDES, portPosition } from '../../geometry/bezier';
import type { Id } from '../../model/types';
import { startConnection } from '../interactions/connectGesture';

interface PortsProps {
  nodeId: Id;
  width: number;
  height: number;
  /** Selected nodes always show their ports. */
  visible: boolean;
}

/**
 * The four connection handles of a node. Visibility is pure CSS: shown when
 * the node is hovered (group-hover), selected, or while any connection is
 * being dragged (the canvas gets data-connecting). No React state changes on
 * hover, so moving the mouse across 300 nodes renders nothing.
 */
export function Ports({ nodeId, width, height, visible }: PortsProps) {
  const local = { x: 0, y: 0, width, height };
  return (
    <>
      {PORT_SIDES.map((side) => {
        const p = portPosition(local, side);
        return (
          <g
            key={side}
            data-port={side}
            className={`cursor-crosshair transition-opacity duration-100 ${
              visible
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 in-data-connecting:opacity-100'
            }`}
            onPointerDown={(event) => {
              startConnection(event, nodeId, side);
            }}
          >
            {/* Larger invisible hit area around the visible dot. */}
            <circle cx={p.x} cy={p.y} r={10} fill="transparent" pointerEvents="all" />
            <circle
              cx={p.x}
              cy={p.y}
              r={4.5}
              fill="white"
              stroke={SELECTION_COLOR}
              strokeWidth={1.5}
              pointerEvents="none"
            />
          </g>
        );
      })}
    </>
  );
}
