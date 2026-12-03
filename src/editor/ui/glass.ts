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

/**
 * Surface for menus and popovers that hold paragraphs of text. Nearly
 * opaque: over a busy diagram, 70% glass lets nodes show through the text.
 * Keep popovers out of other glass elements (render them in a portal): an
 * element with backdrop-filter is a "backdrop root", so a nested one can
 * only blur its parent, not the canvas behind it.
 */
export const POPOVER_SURFACE = [
  'border border-slate-900/10 bg-white/95 shadow-2xl shadow-slate-900/20 backdrop-blur-xl backdrop-saturate-150',
  'dark:border-white/10 dark:bg-slate-900/95 dark:shadow-black/50',
  'reduced-transparency:bg-white reduced-transparency:backdrop-blur-none',
  'dark:reduced-transparency:bg-slate-900',
].join(' ');
