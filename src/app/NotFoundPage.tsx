import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="flex h-full flex-col items-center justify-center gap-4 bg-white p-8 text-ink-900 dark:bg-ink-950 dark:text-ink-100">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link
        to="/"
        className="rounded-md text-ember-600 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-600 dark:text-ember-400"
      >
        Back to the home page
      </Link>
    </main>
  );
}
