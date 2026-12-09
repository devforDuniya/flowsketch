import { modKeyLabel } from '../lib/platform';

export interface ShortcutEntry {
  action: string;
  /** Alternative ways to do it; each is a sequence of keys or gestures shown as <kbd>. */
  keys: string[][];
}

export interface ShortcutGroup {
  title: string;
  entries: ShortcutEntry[];
}

/**
 * Single source of truth for the shortcuts dialog (and, later, the README
 * table and landing page showcase). Built at call time so the modifier
 * label matches the viewer's platform.
 */
export function shortcutGroups(mod = modKeyLabel()): ShortcutGroup[] {
  return [
    {
      title: 'Canvas',
      entries: [
        { action: 'Pan', keys: [['Space', 'Drag'], ['Middle-drag'], ['Scroll']] },
        { action: 'Zoom at cursor', keys: [[mod, 'Scroll'], ['Pinch']] },
        { action: 'Toggle snap to grid', keys: [['G']] },
        { action: 'Tidy up (left to right)', keys: [['L']] },
        { action: 'Tidy up (top to bottom)', keys: [['Shift', 'L']] },
        { action: 'Play / stop flow', keys: [['P']] },
        { action: 'Show / hide the flow timeline', keys: [['H']] },
      ],
    },
    {
      title: 'Nodes and edges',
      entries: [
        { action: 'Add node', keys: [['Double-click canvas']] },
        { action: 'Insert a template', keys: [['T']] },
        { action: 'Add a live widget', keys: [['W']] },
        { action: 'Edit label', keys: [['Double-click node']] },
        { action: 'Connect', keys: [['Drag from port to port']] },
        { action: 'Move selection', keys: [['Arrow keys']] },
        { action: 'Move 10px', keys: [['Shift', 'Arrow keys']] },
        { action: 'Duplicate', keys: [[mod, 'D']] },
        { action: 'Delete', keys: [['Delete'], ['Backspace']] },
      ],
    },
    {
      title: 'Selection',
      entries: [
        { action: 'Select', keys: [['Click']] },
        { action: 'Add or remove', keys: [['Shift', 'Click']] },
        { action: 'Select area', keys: [['Drag on empty space']] },
        { action: 'Select all', keys: [[mod, 'A']] },
        { action: 'Clear selection', keys: [['Esc']] },
      ],
    },
    {
      title: 'History',
      entries: [
        { action: 'Undo', keys: [[mod, 'Z']] },
        {
          action: 'Redo',
          keys: [
            [mod, 'Shift', 'Z'],
            ['Ctrl', 'Y'],
          ],
        },
      ],
    },
    {
      title: 'Help',
      entries: [{ action: 'Show keyboard shortcuts', keys: [['?']] }],
    },
  ];
}
