import { useDocumentStore } from '../../store/documentStore';

export function EmptyHint() {
  const isEmpty = useDocumentStore((s) => s.doc.nodeOrder.length === 0);
  if (!isEmpty) return null;
  return (
    <p className="pointer-events-none absolute inset-0 m-auto h-fit text-center text-sm text-slate-500 dark:text-slate-400">
      Double-click anywhere to add a node
    </p>
  );
}
