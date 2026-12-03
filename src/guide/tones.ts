/** Colour families for diagram boxes; full class strings so Tailwind keeps them. */
export const TONES = {
  ember: 'fill-ember-50 stroke-ember-400 dark:fill-ember-500/15 dark:stroke-ember-400/70',
  plum: 'fill-plum-50 stroke-plum-400 dark:fill-plum-500/15 dark:stroke-plum-400/70',
  lagoon: 'fill-lagoon-50 stroke-lagoon-400 dark:fill-lagoon-500/15 dark:stroke-lagoon-400/70',
  moss: 'fill-moss-50 stroke-moss-400 dark:fill-moss-500/15 dark:stroke-moss-400/70',
  saffron: 'fill-saffron-50 stroke-saffron-400 dark:fill-saffron-500/15 dark:stroke-saffron-400/70',
  clay: 'fill-ember-100 stroke-ember-600 dark:fill-ember-700/20 dark:stroke-ember-300/70',
  plain: 'fill-white stroke-ink-300 dark:fill-ink-900 dark:stroke-ink-600',
} as const;
export type Tone = keyof typeof TONES;
