import { Fragment, useEffect, useId, useRef } from 'react';
import { uiStore, useUiStore } from '../../store/uiStore';
import { shortcutGroups } from '../shortcutList';
import { GLASS_SURFACE } from './glass';

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-sans text-xs font-medium text-slate-700 shadow-[0_1px_0] shadow-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:shadow-slate-700">
      {children}
    </kbd>
  );
}

/**
 * Keyboard shortcuts reference. Uses the native <dialog> with showModal(),
 * which gives a focus trap, Escape-to-close, the dialog role and an inert
 * page behind it without any custom focus management.
 */
export function ShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsOpen);
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Put focus on a real control instead of the dialog box itself, which would
      // otherwise get the browser's default outline. (React's autoFocus runs at
      // mount, before the dialog opens, so it can't do this.)
      closeRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const close = () => {
    uiStore.getState().setShortcutsOpen(false);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={close}
      onClick={(event) => {
        // A click on the dialog element itself (not its content) is the backdrop.
        if (event.target === event.currentTarget) close();
      }}
      className={`m-auto w-[min(40rem,calc(100%-2rem))] rounded-2xl p-0 outline-none text-slate-900 backdrop:bg-slate-900/30 backdrop:backdrop-blur-sm dark:text-slate-100 ${GLASS_SURFACE}`}
    >
      <div className="max-h-[80vh] overflow-y-auto p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold">
            Keyboard shortcuts
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 dark:text-slate-200 dark:hover:bg-white/10"
          >
            Close
          </button>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {shortcutGroups().map((group) => (
            <section key={group.title}>
              <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                {group.title}
              </h3>
              <table className="w-full text-sm">
                <tbody>
                  {group.entries.map((entry) => (
                    <tr key={entry.action}>
                      <th scope="row" className="py-1 pr-3 text-left font-normal">
                        {entry.action}
                      </th>
                      <td className="py-1 text-right">
                        {entry.keys.map((combo, i) => (
                          <Fragment key={combo.join('+')}>
                            {i > 0 && <span className="mx-1 text-slate-500">or</span>}
                            <span className="inline-flex flex-wrap justify-end gap-1">
                              {combo.map((key) => (
                                <Kbd key={key}>{key}</Kbd>
                              ))}
                            </span>
                          </Fragment>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
