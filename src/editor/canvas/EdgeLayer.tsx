import { memo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useDocumentStore } from '../../store/documentStore';
import { EdgeView } from './EdgeView';

/**
 * Renders edges beneath nodes. Object.keys returns a new array on every call,
 * so useShallow compares the ids element by element; the list re-renders
 * only when edges are added or removed, not when nodes move.
 */
export const EdgeLayer = memo(function EdgeLayer() {
  const edgeIds = useDocumentStore(useShallow((s) => Object.keys(s.doc.edges)));
  return (
    <g>
      {edgeIds.map((id) => (
        <EdgeView key={id} id={id} />
      ))}
    </g>
  );
});
