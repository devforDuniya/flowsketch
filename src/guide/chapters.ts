import type { ComponentType } from 'react';
import { BigPicture, Coordinates, Curves, Performance, StateShape, Undo } from './chaptersCore';
import { Export, Layout, Quality, Saving, Scripts, ValueJourney, Widgets } from './chaptersFlow';

export interface Chapter {
  id: string;
  title: string;
  /** One line shown under the title and in the chapter list. */
  summary: string;
  Content: ComponentType;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'big-picture',
    title: 'The big picture',
    summary: 'Four layers, and why the hard parts are pure functions.',
    Content: BigPicture,
  },
  {
    id: 'coordinates',
    title: 'Two coordinate systems',
    summary: 'World vs screen, and zooming around your cursor.',
    Content: Coordinates,
  },
  {
    id: 'state',
    title: 'One document, shared pieces',
    summary: 'The data shape that makes everything else cheap.',
    Content: StateShape,
  },
  {
    id: 'undo',
    title: 'Undo that understands gestures',
    summary: 'Patches, and why a whole drag is one step.',
    Content: Undo,
  },
  {
    id: 'performance',
    title: '300 nodes at 60 fps',
    summary: 'Re-render only what changed, and measure it.',
    Content: Performance,
  },
  {
    id: 'curves',
    title: 'Curves, ports and hit-testing',
    summary: 'Bézier edges, and moving at constant speed.',
    Content: Curves,
  },
  {
    id: 'layout',
    title: 'Auto-layout in four steps',
    summary: 'From a tangle to tidy layers.',
    Content: Layout,
  },
  {
    id: 'widgets',
    title: 'Live widgets in sandboxes',
    summary: 'Running apps safely next to your diagram.',
    Content: Widgets,
  },
  {
    id: 'value-journey',
    title: 'How a value travels',
    summary: 'From a calculator, through a script, to a display.',
    Content: ValueJourney,
  },
  {
    id: 'scripts',
    title: 'Scripts with a time limit',
    summary: 'Web Workers, and why an infinite loop is harmless.',
    Content: Scripts,
  },
  {
    id: 'saving',
    title: 'Saving, tabs and versions',
    summary: 'Autosave, sync between tabs, migrations.',
    Content: Saving,
  },
  {
    id: 'export',
    title: 'Exporting',
    summary: 'Standalone SVG, 2× PNG and JSON.',
    Content: Export,
  },
  {
    id: 'quality',
    title: 'How it stays correct',
    summary: 'Tests, CI and accessibility.',
    Content: Quality,
  },
];
