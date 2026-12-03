import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
import { NotFoundPage } from './NotFoundPage';

// Each route is its own chunk: visitors to the landing page don't download the editor.
const LandingPage = lazy(() => import('../landing/LandingPage'));
const EditorPage = lazy(() => import('../editor/EditorPage'));
const GuidePage = lazy(() => import('../guide/GuidePage'));

export function AppRoutes() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading…</div>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/editor" element={<EditorPage />} />
          <Route path="/architecture" element={<GuidePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
