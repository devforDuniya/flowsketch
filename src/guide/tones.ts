/** Colour families for diagram boxes; full class strings so Tailwind keeps them. */
export const TONES = {
  indigo: 'fill-indigo-50 stroke-indigo-400 dark:fill-indigo-500/15 dark:stroke-indigo-400/70',
  violet: 'fill-violet-50 stroke-violet-400 dark:fill-violet-500/15 dark:stroke-violet-400/70',
  sky: 'fill-sky-50 stroke-sky-400 dark:fill-sky-500/15 dark:stroke-sky-400/70',
  emerald: 'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-500/15 dark:stroke-emerald-400/70',
  amber: 'fill-amber-50 stroke-amber-400 dark:fill-amber-500/15 dark:stroke-amber-400/70',
  rose: 'fill-rose-50 stroke-rose-400 dark:fill-rose-500/15 dark:stroke-rose-400/70',
  slate: 'fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-600',
} as const;
export type Tone = keyof typeof TONES;
