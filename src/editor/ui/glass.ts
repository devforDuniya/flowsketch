/**
 * Frosted "liquid glass" surface for floating editor chrome. Translucent
 * with a backdrop blur so the dot grid shows through softly; solid when the
 * user has asked the OS to reduce transparency. Text on it stays dark enough
 * for 4.5:1 contrast even over the busiest backdrop because the fill is ≥ 70%
 * opaque.
 */
export const GLASS_SURFACE = [
  'border border-white/60 bg-white/70 shadow-lg shadow-slate-900/10 backdrop-blur-xl backdrop-saturate-150',
  'dark:border-white/10 dark:bg-slate-900/70 dark:shadow-black/40',
  'reduced-transparency:bg-white reduced-transparency:backdrop-blur-none',
  'dark:reduced-transparency:bg-slate-900',
].join(' ');
