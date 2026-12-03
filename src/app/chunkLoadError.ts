/**
 * A lazily loaded chunk failed to download: typically a tab left open across
 * a deploy (the old hashed file is gone) or a dev server with stale
 * dependencies. Reloading fetches the current files.
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      error.message,
    )
  );
}
