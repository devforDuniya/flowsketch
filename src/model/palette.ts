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
  white: { name: 'White', fill: '#ffffff', stroke: '#64748b' },
  slate: { name: 'Slate', fill: '#e2e8f0', stroke: '#64748b' },
  blue: { name: 'Blue', fill: '#bfdbfe', stroke: '#2563eb' },
  green: { name: 'Green', fill: '#bbf7d0', stroke: '#16a34a' },
  yellow: { name: 'Yellow', fill: '#fef08a', stroke: '#a16207' },
  orange: { name: 'Orange', fill: '#fed7aa', stroke: '#ea580c' },
  red: { name: 'Red', fill: '#fecaca', stroke: '#dc2626' },
  purple: { name: 'Purple', fill: '#e9d5ff', stroke: '#9333ea' },
};

/** Label colour used on every fill. */
export const NODE_TEXT_COLOR = '#0f172a';

/** Outline colour for selected nodes and edges. */
export const SELECTION_COLOR = '#6366f1';

/** Canvas backgrounds the outlines must stay visible against. */
export const CANVAS_BACKGROUNDS = { light: '#f8fafc', dark: '#020617' } as const;
