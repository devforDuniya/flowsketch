import { modKeyLabel } from '../../lib/platform';
import { useDocumentStore } from '../../store/documentStore';
import { uiStore, useUiStore } from '../../store/uiStore';
import { clearCanvas } from '../commands';
import { ModalDialog } from './ModalDialog';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Confirms clearing the canvas, saying exactly what will go and how to get it back. */
export function ClearCanvasDialog() {
  const open = useUiStore((s) => s.clearConfirmOpen);
  const nodeCount = useDocumentStore((s) => s.doc.nodeOrder.length);
  const edgeCount = useDocumentStore((s) => Object.keys(s.doc.edges).length);
  const close = () => {
    uiStore.getState().setClearConfirmOpen(false);
  };

  return (
    <ModalDialog
      open={open}
      onClose={close}
      title="Clear the canvas?"
      widthClass="w-[min(26rem,calc(100%-2rem))]"
    >
      <p className="text-sm text-slate-600 dark:text-slate-300">
        This removes {plural(nodeCount, 'node')} and {plural(edgeCount, 'connection')}. You can undo
        it with {modKeyLabel()}+Z.
      </p>
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() => {
            close();
            if (clearCanvas()) {
              uiStore.getState().setNotice({
                kind: 'success',
                message: `Canvas cleared. Press ${modKeyLabel()}+Z to bring it back.`,
              });
            }
          }}
          className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          Clear canvas
        </button>
      </div>
    </ModalDialog>
  );
}
