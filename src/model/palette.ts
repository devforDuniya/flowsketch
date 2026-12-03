/**
 * Fill ids are stored in saved diagrams, so they keep their original names;
 * what users see is each swatch's `name` (e.g. id `blue` is shown as Lagoon).
 */
export const PALETTE_COLORS = [
  'white',
  'slate',
  'blue',
  'green',
  'yellow',
  'orange',
  'red',
  'purple',
] as const;
export type PaletteColor = (typeof PALETTE_COLORS)[number];

export interface Swatch {
  readonly name: string;
  /** Node background. Light enough for dark label text in both themes. */
  readonly fill: string;
  /** Node outline. At least 3:1 against both canvas backgrounds (WCAG 1.4.11). */
  readonly stroke: string;
}

export const PALETTE: Record<PaletteColor, Swatch> = {
  white: { name: 'Paper', fill: '#fffdf9', stroke: '#7d7468' },
  slate: { name: 'Stone', fill: '#e6e0d6', stroke: '#7d7468' },
  blue: { name: 'Lagoon', fill: '#bfe9df', stroke: '#1b9886' },
  green: { name: 'Moss', fill: '#dbe8c4', stroke: '#719233' },
  yellow: { name: 'Saffron', fill: '#ffe7a6', stroke: '#cc7406' },
  orange: { name: 'Ember', fill: '#ffd6c2', stroke: '#e5521f' },
  red: { name: 'Clay', fill: '#f7cfca', stroke: '#d0453a' },
  purple: { name: 'Plum', fill: '#efd4e6', stroke: '#b0528f' },
};

/** Label colour used on every fill. */
export const NODE_TEXT_COLOR = '#1c1916';

/** Outline colour for selected nodes and edges (ember-500). */
export const SELECTION_COLOR = '#e5521f';

/** Plain edge colour (ink-500). */
export const EDGE_COLOR = '#7d7468';

/**
 * Data in motion: particles, pulses and value badges (lagoon). Kept apart
 * from the selection colour so "what you picked" and "what is flowing"
 * never look alike.
 */
export const FLOW_COLOR = '#1b9886';
/** Pale inner glow of a flow particle (lagoon-200). */
export const FLOW_GLOW = '#a3e6d6';

/** Canvas backgrounds the outlines must stay visible against (ink-50, ink-950). */
export const CANVAS_BACKGROUNDS = { light: '#f8f5f0', dark: '#141210' } as const;
