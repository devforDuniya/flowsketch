import { Link } from 'react-router-dom';
import { REPO_URL } from '../app/links';

// Placeholder for Phase 0. The animated landing page is built in Phase 6.
export default function LandingPage() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-6 bg-white p-8 text-center text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <h1 className="text-4xl font-bold tracking-tight">FlowSketch</h1>
      <p className="max-w-md text-slate-600 dark:text-slate-400">
        A diagram editor built from scratch on SVG: nodes, curved edges, pan and zoom, undo and
        redo.
      </p>
      <div className="flex gap-4">
        <Link
          to="/editor"
          className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Open editor
        </Link>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="rounded-md border border-slate-300 px-4 py-2 font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:hover:bg-slate-900"
        >
          View source on GitHub
        </a>
      </div>
    </main>
  );
}
