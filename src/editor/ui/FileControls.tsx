import { useEffect, useId, useRef, useState } from 'react';
import { useDocumentStore } from '../../store/documentStore';
import { exportDiagram, importDiagramFile, type ExportFormat } from '../fileActions';
import { POPOVER_SURFACE } from './glass';
import { ExportIcon, ImportIcon } from './icons';
import { ToolbarButton } from './ToolbarButton';

export function ImportButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <ToolbarButton
        label="Import JSON"
        onClick={() => {
          inputRef.current?.click();
        }}
      >
        <ImportIcon />
      </ToolbarButton>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        data-testid="import-input"
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          // Reset so choosing the same file again still fires change.
          input.value = '';
          if (file) void importDiagramFile(file);
        }}
      />
    </>
  );
}

const EXPORT_OPTIONS: { format: ExportFormat; label: string; needsContent: boolean }[] = [
  { format: 'svg', label: 'SVG image', needsContent: true },
  { format: 'png', label: 'PNG image (2×)', needsContent: true },
  { format: 'json', label: 'JSON file', needsContent: false },
];

/**
 * Disclosure button revealing export options. A disclosure (button with
 * aria-expanded controlling a list of buttons) rather than an ARIA menu:
 * simpler, and screen readers handle it well for a handful of actions.
 */
export function ExportMenu() {
  const [open, setOpen] = useState(false);
  const hasContent = useDocumentStore((s) => s.doc.nodeOrder.length > 0);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          // Mark handled so the editor's Escape (clear selection) skips it.
          event.preventDefault();
          setOpen(false);
          containerRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
        }
      }}
    >
      <ToolbarButton
        label="Export"
        expanded={open}
        controls={panelId}
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        <ExportIcon />
      </ToolbarButton>
      {open && (
        <div
          id={panelId}
          className={`absolute top-full right-0 mt-2 flex w-44 flex-col rounded-xl p-1 ${POPOVER_SURFACE}`}
        >
          {EXPORT_OPTIONS.map(({ format, label, needsContent }) => (
            <button
              key={format}
              type="button"
              disabled={needsContent && !hasContent}
              onClick={() => {
                setOpen(false);
                void exportDiagram(format);
              }}
              className="rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-white/10"
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
