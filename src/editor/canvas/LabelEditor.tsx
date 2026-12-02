import { useEffect, useRef, useState } from 'react';
import { worldToScreen } from '../../geometry/transform';
import { NODE_TEXT_COLOR } from '../../model/palette';
import type { Id } from '../../model/types';
import { MAX_LABEL_LENGTH } from '../../persistence/schema';
import { documentStore, useDocumentStore } from '../../store/documentStore';
import { uiStore, useUiStore } from '../../store/uiStore';
import { useViewportStore } from '../../store/viewportStore';

/** HTML input laid over the node being edited. Mounted only while editing. */
export function LabelEditor() {
  const editingId = useUiStore((s) => s.editingNodeId);
  // key: a fresh input (and fresh local state) for each node edited.
  return editingId === null ? null : <LabelInput key={editingId} id={editingId} />;
}

function LabelInput({ id }: { id: Id }) {
  const node = useDocumentStore((s) => s.doc.nodes[id]);
  const viewport = useViewportStore((s) => s.viewport);
  const [value, setValue] = useState(node?.label ?? '');
  const inputRef = useRef<HTMLInputElement>(null);
  // Enter saves and unmounts the input, which can also fire blur; save only once.
  const finishedRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  if (!node) return null;

  const finish = (save: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (save && value !== node.label) documentStore.getState().updateNodes([id], { label: value });
    uiStore.getState().stopEditing();
  };

  const topLeft = worldToScreen({ x: node.x, y: node.y }, viewport);
  return (
    <input
      ref={inputRef}
      aria-label="Node label"
      value={value}
      maxLength={MAX_LABEL_LENGTH}
      onChange={(event) => {
        setValue(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') finish(true);
        else if (event.key === 'Escape') finish(false);
      }}
      onBlur={() => {
        finish(true);
      }}
      className="absolute rounded-md bg-white/90 px-2 text-center outline-2 outline-indigo-600"
      style={{
        left: topLeft.x,
        top: topLeft.y,
        width: node.width * viewport.zoom,
        height: node.height * viewport.zoom,
        fontSize: 14 * viewport.zoom,
        color: NODE_TEXT_COLOR,
      }}
    />
  );
}
