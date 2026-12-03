import { Component, type ErrorInfo, type ReactNode } from 'react';
import { isChunkLoadError } from './chunkLoadError';

interface State {
  error: unknown;
}

/**
 * Catches render errors (including failed lazy imports) so the app shows a
 * clear message and a Reload button instead of a blank page. The diagram
 * itself is autosaved, so reloading loses nothing that was saved.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('[FlowSketch] Something went wrong while rendering.', error, info.componentStack);
  }

  override render(): ReactNode {
    const { error } = this.state;
    if (error === null) return this.props.children;
    const outdated = isChunkLoadError(error);
    return (
      <main
        role="alert"
        className="flex h-full flex-col items-center justify-center gap-4 bg-slate-50 p-8 text-center text-slate-900 dark:bg-slate-950 dark:text-slate-100"
      >
        <h1 className="text-2xl font-semibold">
          {outdated ? 'FlowSketch was updated' : 'Something went wrong'}
        </h1>
        <p className="max-w-md text-slate-600 dark:text-slate-300">
          {outdated
            ? 'Part of the app couldn’t load because a newer version is available. Reload to get it.'
            : 'The page hit an unexpected error. Reloading usually fixes it.'}{' '}
          Your diagram is saved in this browser.
        </p>
        {outdated && import.meta.env.DEV && (
          // In development this comes from Vite's dependency cache, which a
          // reload can't fix: the running server keeps serving stale files.
          <p className="max-w-md rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
            Running locally? Stop the dev server (Ctrl+C) and start it again with{' '}
            <code className="font-mono font-semibold">npm run dev -- --force</code>, then reload.
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            window.location.reload();
          }}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Reload
        </button>
      </main>
    );
  }
}
