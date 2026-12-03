import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isChunkLoadError } from './chunkLoadError';
import { ErrorBoundary } from './ErrorBoundary';

function Throws({ error }: { error: Error }): never {
  throw error;
}

beforeEach(() => {
  // React logs caught render errors; the boundary logs its own line too.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('shows an update message with a Reload button when a lazy chunk fails to load', () => {
    render(
      <ErrorBoundary>
        <Throws
          error={
            new TypeError('Failed to fetch dynamically imported module: /assets/EditorPage-abc.js')
          }
        />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: 'FlowSketch was updated' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Your diagram is saved in this browser.');
    // Tests run in development mode, where a reload alone can't help.
    expect(screen.getByRole('alert')).toHaveTextContent('npm run dev -- --force');
  });

  it('shows a general message for other errors instead of a blank page', () => {
    render(
      <ErrorBoundary>
        <Throws error={new Error('boom')} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
  });

  it('renders its children when nothing fails', () => {
    render(
      <ErrorBoundary>
        <p>Fine</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('Fine')).toBeInTheDocument();
  });
});

describe('isChunkLoadError', () => {
  it('recognises chunk-load failures across browsers', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: x'))).toBe(
      true,
    );
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(new Error('boom'))).toBe(false);
    expect(isChunkLoadError('not an error')).toBe(false);
  });
});
