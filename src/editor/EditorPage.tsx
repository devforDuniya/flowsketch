import { Canvas } from './canvas/Canvas';
import { EmptyHint } from './canvas/EmptyHint';
import { useSpaceToPan } from './interactions/useSpaceToPan';

export default function EditorPage() {
  useSpaceToPan();

  return (
    <main className="relative h-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <h1 className="sr-only">Editor</h1>
      <Canvas />
      <EmptyHint />
    </main>
  );
}
