import { useEffect } from 'react';
import { connectWidgetRuntime } from '../widgets/instance';
import { Canvas } from './canvas/Canvas';
import { TemplatesDialog } from '../templates/TemplatesDialog';
import { StudioRail } from './studio/StudioRail';
import { EmptyHint } from './canvas/EmptyHint';
import { LabelEditor } from './canvas/LabelEditor';
import { useEditorShortcuts } from './interactions/useEditorShortcuts';
import { useSpaceToPan } from './interactions/useSpaceToPan';
import { ClearCanvasDialog } from './ui/ClearCanvasDialog';
import { Minimap } from './ui/Minimap';
import { NoticeArea } from './ui/NoticeArea';
import { PropertiesPanel } from './ui/PropertiesPanel';
import { SelectionAnnouncer } from './ui/SelectionAnnouncer';
import { ShortcutsDialog } from './ui/ShortcutsDialog';
import { Toolbar } from './ui/Toolbar';
import { TimelineBar } from '../widgets/TimelineBar';

export default function EditorPage() {
  useSpaceToPan();
  useEffect(connectWidgetRuntime, []);
  useEditorShortcuts();

  return (
    <main className="relative h-full overflow-hidden bg-ink-50 text-ink-900 dark:bg-ink-950 dark:text-ink-100">
      <h1 className="sr-only">Editor</h1>
      <p id="canvas-help" className="sr-only">
        Double-click to add a node. Tab moves between nodes; arrow keys move the selection, Enter
        renames, Delete removes. Press question mark for all keyboard shortcuts.
      </p>
      <SelectionAnnouncer />
      <Canvas />
      <EmptyHint />
      <LabelEditor />
      {/* Phones: toolbar and studio tools stack at the top, clear of the
          properties sheet at the bottom. From sm up each docks on its own. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 px-4 pt-3 sm:contents">
        <Toolbar />
        <StudioRail />
        <TimelineBar />
      </div>
      <Minimap />
      <PropertiesPanel />
      <ShortcutsDialog />
      <TemplatesDialog />
      <ClearCanvasDialog />
      <NoticeArea />
    </main>
  );
}
