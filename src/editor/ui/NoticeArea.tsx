import { useEffect } from 'react';
import { uiStore, useUiStore } from '../../store/uiStore';
import { GLASS_SURFACE } from './glass';

const SUCCESS_TIMEOUT_MS = 4000;

/**
 * Shows import/export results. Errors use role="alert" and stay until
 * dismissed (they explain what to fix); successes use role="status" and
 * fade on their own.
 */
export function NoticeArea() {
  const notice = useUiStore((s) => s.notice);

  useEffect(() => {
    if (notice?.kind !== 'success') return;
    const timer = setTimeout(() => {
      uiStore.getState().setNotice(null);
    }, SUCCESS_TIMEOUT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  if (!notice) return null;
  const isError = notice.kind === 'error';
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-4 pb-4">
      <div
        role={isError ? 'alert' : 'status'}
        className={`pointer-events-auto flex max-w-lg items-start gap-3 rounded-xl px-4 py-3 text-sm ${GLASS_SURFACE} ${
          isError ? 'text-red-800 dark:text-red-200' : 'text-slate-800 dark:text-slate-100'
        }`}
      >
        <p className="whitespace-pre-line">{notice.message}</p>
        <button
          type="button"
          aria-label="Dismiss message"
          onClick={() => {
            uiStore.getState().setNotice(null);
          }}
          className="-my-1 rounded-md px-1.5 py-1 text-slate-500 hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:hover:bg-white/10"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
