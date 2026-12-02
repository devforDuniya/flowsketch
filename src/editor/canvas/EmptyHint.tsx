import { useDocumentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';

export function EmptyHint() {
  const isEmpty = useDocumentStore((s) => s.doc.nodeOrder.length === 0);
  if (!isEmpty) return null;
  return (
    <div className="pointer-events-none absolute inset-0 m-auto flex h-fit flex-col items-center gap-3 text-center text-sm text-slate-500 dark:text-slate-400">
      <p>Double-click anywhere to add a node</p>
      <p className="text-xs">or</p>
      <button
        type="button"
        onClick={() => {
          uiStore.getState().setTemplatesOpen(true);
        }}
        className="pointer-events-auto rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        Start from a template
      </button>
    </div>
  );
}
