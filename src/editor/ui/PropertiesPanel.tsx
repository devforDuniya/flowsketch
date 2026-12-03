import { useId, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PALETTE, PALETTE_COLORS } from '../../model/palette';
import { shapeGeometry } from '../../model/shapeGeometry';
import { SHAPES, type Shape } from '../../model/types';
import { MAX_LABEL_LENGTH, MAX_NODE_SIZE, MIN_NODE_SIZE } from '../../persistence/schema';
import { documentStore, useDocumentStore } from '../../store/documentStore';
import { useUiStore } from '../../store/uiStore';
import { deleteSelection } from '../commands';
import { existingEdgeIds, existingNodeIds, summarizeNodes, type Shared } from '../selectionSummary';
import { WIDGET_MIN_SIZE } from '../../widgets/types';
import { WidgetProperties } from '../../widgets/WidgetProperties';
import { GLASS_SURFACE } from './glass';

const SHAPE_NAMES: Record<Shape, string> = {
  rect: 'Rectangle',
  rounded: 'Rounded rectangle',
  ellipse: 'Ellipse',
  diamond: 'Diamond',
};

function ShapePreview({ shape }: { shape: Shape }) {
  const g = shapeGeometry(shape, 28, 18);
  const paint = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 };
  return (
    <svg width="32" height="22" viewBox="-2 -2 32 22" aria-hidden="true" focusable="false">
      {g.kind === 'rect' && <rect width={g.width} height={g.height} rx={g.rx ? 5 : 0} {...paint} />}
      {g.kind === 'ellipse' && <ellipse cx={g.cx} cy={g.cy} rx={g.rx} ry={g.ry} {...paint} />}
      {g.kind === 'polygon' && <polygon points={g.points} {...paint} />}
    </svg>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-0 p-0">
      <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

/** A visually styled native radio: keeps arrow-key navigation and form semantics for free. */
function RadioTile({
  name,
  checked,
  label,
  onSelect,
  children,
  className = '',
}: {
  name: string;
  checked: boolean;
  label: string;
  onSelect: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`relative cursor-pointer ${className}`} title={label}>
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
        className="peer sr-only"
      />
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className="grid h-9 place-items-center rounded-lg border border-slate-900/10 text-slate-700 transition-colors peer-checked:border-indigo-500 peer-checked:bg-indigo-500/10 peer-checked:text-indigo-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-indigo-600 hover:bg-slate-900/5 dark:border-white/10 dark:text-slate-200 dark:peer-checked:text-indigo-200 dark:hover:bg-white/10"
      >
        {children}
      </span>
    </label>
  );
}

/** Number field that commits on Enter or blur (one undo step), clamped to the schema limits. */
function SizeField({
  label,
  value,
  onCommit,
  min = MIN_NODE_SIZE,
}: {
  label: string;
  value: Shared<number>;
  onCommit: (value: number) => void;
  /** Widgets need room for their header, app and footer. */
  min?: number;
}) {
  const id = useId();
  const shown = value === 'mixed' ? '' : String(value);
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const number = Number(draft);
    setDraft(null);
    if (draft.trim() === '' || !Number.isFinite(number)) return;
    onCommit(Math.round(Math.min(MAX_NODE_SIZE, Math.max(min, number))));
  };
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="w-4 text-xs text-slate-500 dark:text-slate-400">
        {label.charAt(0)}
        <span className="sr-only">{label.slice(1)}</span>
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={MAX_NODE_SIZE}
        step={16}
        placeholder={value === 'mixed' ? 'Mixed' : undefined}
        value={draft ?? shown}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape') setDraft(null);
        }}
        className="w-full min-w-0 rounded-lg border border-slate-900/10 bg-white/60 px-2 py-1.5 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-slate-800/60"
      />
    </div>
  );
}

function LabelField({ nodeId, label }: { nodeId: string; label: string }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== label) {
      documentStore.getState().updateNodes([nodeId], { label: draft });
    }
    setDraft(null);
  };
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400"
      >
        Label
      </label>
      <input
        id={id}
        value={draft ?? label}
        maxLength={MAX_LABEL_LENGTH}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape') setDraft(null);
        }}
        className="w-full rounded-lg border border-slate-900/10 bg-white/60 px-2.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-slate-800/60"
      />
    </div>
  );
}

// Colour is passed separately: two text-* utilities on one element resolve by
// stylesheet order, not class order, so "add a red class" doesn't override.
const actionButton = (color: string) =>
  `flex-1 rounded-lg border border-slate-900/10 px-3 py-1.5 text-sm font-medium hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 dark:border-white/10 dark:hover:bg-white/10 ${color}`;

/**
 * Edits the current selection. Every control writes through the document
 * store, so each change is one undo step, and multi-selection edits apply
 * to all selected nodes at once ("Mixed" shows where they differ).
 */
export function PropertiesPanel() {
  const selectedNodeIds = useUiStore((s) => s.selectedNodeIds);
  const selectedEdgeIds = useUiStore((s) => s.selectedEdgeIds);
  // Each selector returns either an array of ids (useShallow compares its
  // elements) or an object of primitives, so the panel re-renders only when
  // what it shows changes, not on every document update (e.g. a drag).
  const nodeIds = useDocumentStore(useShallow((s) => existingNodeIds(s.doc, selectedNodeIds)));
  const edgeIds = useDocumentStore(useShallow((s) => existingEdgeIds(s.doc, selectedEdgeIds)));
  const summary = useDocumentStore(useShallow((s) => summarizeNodes(s.doc, nodeIds)));
  // Widgets have no shape or fill; a single selected widget shows its own settings.
  const allWidgets = useDocumentStore(
    (s) => nodeIds.length > 0 && nodeIds.every((id) => s.doc.nodes[id]?.widget),
  );
  const widget = useDocumentStore((s) =>
    nodeIds.length === 1 && nodeIds[0] ? s.doc.nodes[nodeIds[0]]?.widget : undefined,
  );
  const groupName = useId();
  if (nodeIds.length === 0 && edgeIds.length === 0) return null;

  const update = documentStore.getState().updateNodes;
  const heading =
    nodeIds.length > 0
      ? `${nodeIds.length} node${nodeIds.length === 1 ? '' : 's'}${
          edgeIds.length > 0 ? `, ${edgeIds.length} edge${edgeIds.length === 1 ? '' : 's'}` : ''
        }`
      : `${edgeIds.length} edge${edgeIds.length === 1 ? '' : 's'}`;

  return (
    <aside
      aria-label="Properties"
      className={`pointer-events-auto absolute inset-x-4 bottom-4 max-h-[45vh] overflow-y-auto rounded-2xl p-4 text-slate-900 sm:inset-x-auto sm:top-20 sm:right-4 sm:bottom-auto sm:max-h-[calc(100%-15rem)] ${widget ? 'sm:w-80' : 'sm:w-64'} dark:text-slate-100 ${GLASS_SURFACE}`}
    >
      <h2 className="mb-4 text-sm font-semibold">{heading}</h2>
      <div className="flex flex-col gap-5">
        {summary.label !== null && nodeIds[0] && (
          // key: reset the draft when a different node is selected
          <LabelField key={nodeIds[0]} nodeId={nodeIds[0]} label={summary.label} />
        )}

        {widget && nodeIds[0] && <WidgetProperties nodeId={nodeIds[0]} spec={widget} />}

        {nodeIds.length > 0 && (
          <>
            {!allWidgets && (
              <>
                <Section title={summary.shape === 'mixed' ? 'Shape (mixed)' : 'Shape'}>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SHAPES.map((shape) => (
                      <RadioTile
                        key={shape}
                        name={`${groupName}-shape`}
                        label={SHAPE_NAMES[shape]}
                        checked={summary.shape === shape}
                        onSelect={() => {
                          update(nodeIds, { shape });
                        }}
                      >
                        <ShapePreview shape={shape} />
                      </RadioTile>
                    ))}
                  </div>
                </Section>

                <Section title={summary.fill === 'mixed' ? 'Fill (mixed)' : 'Fill'}>
                  <div className="grid grid-cols-8 gap-1.5">
                    {PALETTE_COLORS.map((color) => (
                      <RadioTile
                        key={color}
                        name={`${groupName}-fill`}
                        label={PALETTE[color].name}
                        checked={summary.fill === color}
                        onSelect={() => {
                          update(nodeIds, { fill: color });
                        }}
                        className="[&>span:last-child]:h-6"
                      >
                        <span
                          className="block size-4 rounded-full border"
                          style={{
                            background: PALETTE[color].fill,
                            borderColor: PALETTE[color].stroke,
                          }}
                        />
                      </RadioTile>
                    ))}
                  </div>
                </Section>
              </>
            )}

            <Section title="Size">
              <div className="grid grid-cols-2 gap-2">
                <SizeField
                  key={`w-${nodeIds.join()}`}
                  label="Width"
                  min={allWidgets ? WIDGET_MIN_SIZE.width : MIN_NODE_SIZE}
                  value={summary.width ?? 'mixed'}
                  onCommit={(width) => {
                    update(nodeIds, { width });
                  }}
                />
                <SizeField
                  key={`h-${nodeIds.join()}`}
                  label="Height"
                  min={allWidgets ? WIDGET_MIN_SIZE.height : MIN_NODE_SIZE}
                  value={summary.height ?? 'mixed'}
                  onCommit={(height) => {
                    update(nodeIds, { height });
                  }}
                />
              </div>
            </Section>
          </>
        )}

        <div className="flex gap-2">
          {edgeIds.length > 0 && (
            <button
              type="button"
              className={actionButton('text-slate-700 dark:text-slate-200')}
              onClick={() => {
                documentStore.getState().reverseEdges(edgeIds);
              }}
            >
              Reverse direction
            </button>
          )}
          <button
            type="button"
            className={actionButton('text-red-700 dark:text-red-300')}
            onClick={deleteSelection}
          >
            Delete
          </button>
        </div>
      </div>
    </aside>
  );
}
