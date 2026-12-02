import { ModalDialog } from '../editor/ui/ModalDialog';
import { exportSvg } from '../export/svgExport';
import { uiStore, useUiStore } from '../store/uiStore';
import { insertTemplate } from './insertTemplate';
import { buildTemplate, TEMPLATES } from './templates';

/** Previews are the real SVG export of each template, built once. */
const previews = new Map(
  TEMPLATES.map((spec) => {
    const svg = exportSvg(buildTemplate(spec), 24)?.svg ?? '';
    return [spec.id, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`];
  }),
);

export function TemplatesDialog() {
  const open = useUiStore((s) => s.templatesOpen);
  const close = () => {
    uiStore.getState().setTemplatesOpen(false);
  };
  return (
    <ModalDialog
      open={open}
      onClose={close}
      title="Start from a template"
      widthClass="w-[min(56rem,calc(100%-2rem))]"
    >
      <ul className="grid gap-4 sm:grid-cols-3">
        {TEMPLATES.map((spec) => (
          <li key={spec.id}>
            <button
              type="button"
              onClick={() => {
                close();
                insertTemplate(spec);
              }}
              className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-slate-900/10 bg-white/60 text-left transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-slate-800/50 dark:hover:border-indigo-400"
            >
              <span className="grid aspect-[4/3] place-items-center bg-slate-50 p-3 dark:bg-slate-100">
                <img src={previews.get(spec.id)} alt="" className="max-h-full max-w-full" />
              </span>
              <span className="flex flex-1 flex-col gap-1 p-3">
                <span className="font-semibold">{spec.name}</span>
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  {spec.description}
                </span>
                <span className="mt-auto pt-2 text-xs text-slate-500 dark:text-slate-400">
                  {spec.nodes.length} steps · {spec.edges.length} connections
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </ModalDialog>
  );
}
