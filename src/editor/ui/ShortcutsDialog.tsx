import { Fragment } from 'react';
import { uiStore, useUiStore } from '../../store/uiStore';
import { shortcutGroups } from '../shortcutList';
import { ModalDialog } from './ModalDialog';

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded-md border border-ink-300 bg-white px-1.5 py-0.5 font-sans text-xs font-medium text-ink-700 shadow-[0_1px_0] shadow-ink-300 dark:border-ink-600 dark:bg-ink-800 dark:text-ink-200 dark:shadow-ink-700">
      {children}
    </kbd>
  );
}

/** Keyboard shortcuts reference, generated from the shared shortcut list. */
export function ShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsOpen);
  return (
    <ModalDialog
      open={open}
      title="Keyboard shortcuts"
      onClose={() => {
        uiStore.getState().setShortcutsOpen(false);
      }}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        {shortcutGroups().map((group) => (
          <section key={group.title}>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-ink-500 uppercase dark:text-ink-400">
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
                          {i > 0 && <span className="mx-1 text-ink-500">or</span>}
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
    </ModalDialog>
  );
}
