import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-4 bg-white p-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link
        to="/"
        className="rounded-md text-indigo-600 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:text-indigo-400"
      >
        Back to the home page
      </Link>
    </main>
  );
}
