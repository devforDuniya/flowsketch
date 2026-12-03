import type { DiagramNode } from '../model/types';
import { WIDGET_META } from './types';

/** An edge carries data when its source widget emits and its target widget accepts input. */
export function isDataWire(
  source: DiagramNode | undefined,
  target: DiagramNode | undefined,
): boolean {
  return (
    source?.widget !== undefined &&
    target?.widget !== undefined &&
    WIDGET_META[source.widget.type].emits &&
    WIDGET_META[target.widget.type].accepts
  );
}
