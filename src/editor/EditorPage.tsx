import { useEffect } from 'react';
import { connectWidgetRuntime } from '../widgets/instance';
import { Canvas } from './canvas/Canvas';
import { TemplatesDialog } from '../templates/TemplatesDialog';
import { StudioRail } from './studio/StudioRail';
import { EmptyHint } from './canvas/EmptyHint';
import { LabelEditor } from './canvas/LabelEditor';
import { useEditorShortcuts } from './interactions/useEditorShortcuts';
import { useSpaceToPan } from './interactions/useSpaceToPan';
import { Minimap } from './ui/Minimap';
import { NoticeArea } from './ui/NoticeArea';
import { PropertiesPanel } from './ui/PropertiesPanel';
import { SelectionAnnouncer } from './ui/SelectionAnnouncer';
import { ShortcutsDialog } from './ui/ShortcutsDialog';
import { Toolbar } from './ui/Toolbar';

export default function EditorPage() {
  useSpaceToPan();
  useEffect(connectWidgetRuntime, []);
  useEditorShortcuts();

  return (
    <main className="relative h-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <h1 className="sr-only">Editor</h1>
      <p id="canvas-help" className="sr-only">
        Double-click to add a node. Tab moves between nodes; arrow keys move the selection, Enter
        renames, Delete removes. Press question mark for all keyboard shortcuts.
      </p>
      <SelectionAnnouncer />
      <Canvas />
      <EmptyHint />
      <LabelEditor />
      <Toolbar />
      <StudioRail />
      <Minimap />
      <PropertiesPanel />
      <ShortcutsDialog />
      <TemplatesDialog />
      <NoticeArea />
    </main>
  );
}
