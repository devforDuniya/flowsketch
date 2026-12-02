import { useUiStore } from '../../store/uiStore';

function describe(nodes: number, edges: number): string {
  const parts = [];
  if (nodes > 0) parts.push(`${nodes} node${nodes === 1 ? '' : 's'}`);
  if (edges > 0) parts.push(`${edges} edge${edges === 1 ? '' : 's'}`);
  return parts.length > 0 ? `${parts.join(' and ')} selected` : 'Nothing selected';
}

/**
 * Screen-reader-only live region announcing selection changes, so keyboard
 * users hear the effect of Tab, Ctrl/⌘+A, a marquee or Escape.
 */
export function SelectionAnnouncer() {
  const nodes = useUiStore((s) => s.selectedNodeIds.size);
  const edges = useUiStore((s) => s.selectedEdgeIds.size);
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="sr-only"
      data-testid="selection-announcer"
    >
      {describe(nodes, edges)}
    </div>
  );
}
