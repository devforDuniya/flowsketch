import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { shortcutGroups, type ShortcutEntry } from '../editor/shortcutList';

/** A curated subset, taken from the same data as the editor's shortcuts dialog. */
const SHOWCASE_ACTIONS = [
  'Add node',
  'Connect',
  'Undo',
  'Duplicate',
  'Tidy up (left to right)',
  'Play / stop flow',
  'Insert a template',
  'Zoom at cursor',
];

function Keycap({ label, pressed }: { label: string; pressed: boolean }) {
  return (
    <motion.kbd
      animate={
        pressed
          ? { y: 2, boxShadow: '0 0 0 0 rgb(148 163 184)' }
          : { y: 0, boxShadow: '0 3px 0 0 rgb(148 163 184)' }
      }
      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
      className="inline-flex min-w-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-sans text-sm font-medium text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
    >
      {label}
    </motion.kbd>
  );
}

export function ShortcutShowcase() {
  const reduceMotion = useReducedMotion() ?? false;
  const entries = shortcutGroups()
    .flatMap((group) => group.entries)
    .filter((entry): entry is ShortcutEntry => SHOWCASE_ACTIONS.includes(entry.action))
    .sort((a, b) => SHOWCASE_ACTIONS.indexOf(a.action) - SHOWCASE_ACTIONS.indexOf(b.action));
  // A gentle "someone is typing" highlight that walks through the list.
  const [demo, setDemo] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      setDemo((i) => (i + 1) % entries.length);
    }, 1400);
    return () => {
      clearInterval(timer);
    };
  }, [reduceMotion, entries.length]);

  return (
    <section
      id="shortcuts"
      aria-labelledby="shortcuts-heading"
      className="mx-auto max-w-6xl px-6 py-24"
    >
      <div className="mb-12 max-w-2xl">
        <h2 id="shortcuts-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Fast from the keyboard
        </h2>
        <p className="mt-3 text-slate-600 dark:text-slate-300">
          Everything has a shortcut. Press <kbd className="font-semibold">?</kbd> in the editor for
          the full list.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {entries.map((entry, i) => {
          const keys = entry.keys[0] ?? [];
          const pressed = !reduceMotion && i === demo;
          return (
            <motion.li
              key={entry.action}
              initial={{ opacity: 0, x: i % 2 === 0 ? -24 : 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.5, delay: Math.floor(i / 2) * 0.06 }}
              className={`flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 backdrop-blur-xl transition-colors ${
                pressed
                  ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-500/50 dark:bg-indigo-500/10'
                  : 'border-white/60 bg-white/55 dark:border-white/10 dark:bg-slate-900/50'
              }`}
            >
              <span className="font-medium">{entry.action}</span>
              <span className="flex flex-wrap justify-end gap-1.5">
                {keys.map((key) => (
                  <Keycap key={key} label={key} pressed={pressed} />
                ))}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
