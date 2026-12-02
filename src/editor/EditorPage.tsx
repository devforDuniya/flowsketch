import { Link } from 'react-router-dom';

// Placeholder for Phase 0. The SVG canvas arrives in Phase 2.
export default function EditorPage() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-4 bg-slate-50 p-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <h1 className="text-2xl font-semibold">Editor</h1>
      <p className="text-slate-600 dark:text-slate-400">The canvas is under construction.</p>
      <Link
        to="/"
        className="rounded-md text-indigo-600 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-indigo-400"
      >
        Back to the home page
      </Link>
    </main>
  );
}
