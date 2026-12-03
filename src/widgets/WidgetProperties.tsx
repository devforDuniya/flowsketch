import { useId, useState } from 'react';
import type { Id } from '../model/types';
import { documentStore } from '../store/documentStore';
import { DISPLAY_MODES, type DisplayMode, type WidgetSpec } from './types';
import { normalizeNumberConfig, numberConfigProblem, type NumberConfig } from './numberConfig';
import { checkEmbedUrl } from './urlPolicy';

const label =
  'mb-1.5 block text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400';
const field =
  'w-full rounded-lg border border-slate-900/10 bg-white/60 px-2.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-white/10 dark:bg-slate-800/60';
const hint = 'mt-1.5 text-xs text-slate-500 dark:text-slate-400';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function update(id: Id, changes: Partial<Omit<WidgetSpec, 'type'>>) {
  documentStore.getState().updateWidget(id, changes);
}

/** Code/markup editor that applies on button or ⌘/Ctrl+Enter, so typing isn't one undo step per key. */
function CodeField({
  title,
  value,
  onApply,
  help,
}: {
  title: string;
  value: string;
  onApply: (value: string) => void;
  help: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const dirty = draft !== value;
  return (
    <div>
      <label htmlFor={id} className={label}>
        {title}
      </label>
      <textarea
        id={id}
        value={draft}
        spellCheck={false}
        rows={9}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            onApply(draft);
          }
        }}
        className={`${field} resize-y font-mono text-xs leading-relaxed`}
      />
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">{help}</p>
        <button
          type="button"
          disabled={!dirty}
          onClick={() => {
            onApply(draft);
          }}
          className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 disabled:opacity-40"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

function UrlField({ nodeId, url }: { nodeId: Id; url: string }) {
  const id = useId();
  const [draft, setDraft] = useState(url);
  const check = checkEmbedUrl(draft, window.location.origin);
  const commit = () => {
    if (check.ok && draft !== url) update(nodeId, { url: check.url.href });
  };
  return (
    <div>
      <label htmlFor={id} className={label}>
        Page URL
      </label>
      <input
        id={id}
        type="url"
        value={draft}
        placeholder="https://…"
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
        }}
        aria-invalid={!check.ok}
        className={field}
      />
      <p
        className={check.ok ? hint : 'mt-1.5 text-xs text-red-700 dark:text-red-300'}
        role={check.ok ? undefined : 'alert'}
      >
        {check.ok
          ? 'Sites that forbid framing stay blank. A page can send values by posting the FlowSketch protocol message to its parent.'
          : check.error}
      </p>
    </div>
  );
}

function NumberField({
  title,
  value,
  onCommit,
}: {
  title: string;
  value: number;
  onCommit: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const number = Number(draft);
    setDraft(null);
    if (draft.trim() !== '' && Number.isFinite(number)) onCommit(number);
  };
  return (
    <div>
      <label htmlFor={id} className={label}>
        {title}
      </label>
      <input
        id={id}
        type="number"
        value={draft ?? String(value)}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
        }}
        className={`${field} tabular-nums`}
      />
    </div>
  );
}

/**
 * Range settings for a Number widget. A change that would make the range
 * unusable (min ≥ max, step ≤ 0, start outside the range) is refused with
 * an explanation instead of being saved.
 */
function NumberSettings({ nodeId, spec }: { nodeId: Id; spec: WidgetSpec }) {
  const current = normalizeNumberConfig(spec);
  const [problem, setProblem] = useState<string | null>(null);
  const commit = (change: Partial<NumberConfig>) => {
    const error = numberConfigProblem({ ...current, ...change });
    setProblem(error);
    if (!error) update(nodeId, change);
  };
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <NumberField
          title="Min"
          value={current.min}
          onCommit={(min) => {
            commit({ min });
          }}
        />
        <NumberField
          title="Max"
          value={current.max}
          onCommit={(max) => {
            commit({ max });
          }}
        />
        <NumberField
          title="Step"
          value={current.step}
          onCommit={(step) => {
            commit({ step });
          }}
        />
        <NumberField
          title="Start"
          value={current.value}
          onCommit={(value) => {
            commit({ value });
          }}
        />
      </div>
      {problem && (
        <p role="alert" className="mt-1.5 text-xs text-red-700 dark:text-red-300">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Settings for the selected widget; each change is one undo step and reloads the widget's app. */
export function WidgetProperties({ nodeId, spec }: { nodeId: Id; spec: WidgetSpec }) {
  const displayId = useId();
  switch (spec.type) {
    case 'script':
      return (
        <CodeField
          key={nodeId}
          title="Script"
          value={spec.code ?? ''}
          help="Use input / inputs; return a value. await works."
          onApply={(code) => {
            update(nodeId, { code });
          }}
        />
      );
    case 'html':
      return (
        <CodeField
          key={nodeId}
          title="App HTML"
          value={spec.html ?? ''}
          help="Call flowsketch.emit(value) and flowsketch.onInput(fn)."
          onApply={(html) => {
            update(nodeId, { html });
          }}
        />
      );
    case 'url':
      return <UrlField key={nodeId} nodeId={nodeId} url={spec.url ?? ''} />;
    case 'number':
      return <NumberSettings key={nodeId} nodeId={nodeId} spec={spec} />;
    case 'text':
      return (
        <CodeField
          key={nodeId}
          title="Starting text"
          value={spec.text ?? ''}
          help="Shown when the widget loads."
          onApply={(text) => {
            update(nodeId, { text });
          }}
        />
      );
    case 'display':
      return (
        <div>
          <label htmlFor={displayId} className={label}>
            Render as
          </label>
          <select
            id={displayId}
            value={spec.display ?? 'auto'}
            onChange={(event) => {
              update(nodeId, { display: event.target.value as DisplayMode });
            }}
            className={field}
          >
            {DISPLAY_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode === 'html'
                  ? 'HTML (sandboxed, no scripts)'
                  : mode === 'auto'
                    ? 'Auto-detect'
                    : capitalize(mode)}
              </option>
            ))}
          </select>
          <p className={hint}>
            Auto: numbers big, objects as JSON, text as Markdown, “&lt;…” as HTML.
          </p>
        </div>
      );
    case 'calculator':
      return (
        <p className={hint}>
          Press = to send the result along its wires. A number arriving from a wire fills the
          display.
        </p>
      );
    case 'chart':
      return (
        <p className={hint}>Plots each incoming number (up to 40), or a whole array of numbers.</p>
      );
  }
}
