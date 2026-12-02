import { useEffect, useId, useRef, type ReactNode } from 'react';
import { GLASS_SURFACE } from './glass';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Tailwind width class for the panel. */
  widthClass?: string;
  children: ReactNode;
}

/**
 * Native <dialog> opened with showModal(): the browser provides the focus
 * trap, Escape-to-close, the dialog role and an inert page behind it. This
 * wrapper syncs it with React state (every close path goes through
 * onClose), closes on a backdrop click, and moves focus to the Close button
 * on open (React's autoFocus runs at mount, before the dialog is open).
 */
export function ModalDialog({
  open,
  onClose,
  title,
  widthClass = 'w-[min(40rem,calc(100%-2rem))]',
  children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // A click on the <dialog> element itself (not its content) is the backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
      className={`m-auto rounded-2xl p-0 text-slate-900 outline-none backdrop:bg-slate-900/30 backdrop:backdrop-blur-sm dark:text-slate-100 ${widthClass} ${GLASS_SURFACE}`}
    >
      <div className="max-h-[80vh] overflow-y-auto p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 dark:text-slate-200 dark:hover:bg-white/10"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
