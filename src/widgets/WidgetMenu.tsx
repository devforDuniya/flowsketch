import { useEffect, useRef } from 'react';
import { GLASS_SURFACE } from '../editor/ui/glass';
import { ToolbarButton } from '../editor/ui/ToolbarButton';
import { uiStore, useUiStore } from '../store/uiStore';
import { addWidget } from './commands';
import { WIDGET_META, WIDGET_TYPES } from './types';
import { WidgetIcon } from './WidgetIcon';

const PlugIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="3" y="3" width="8" height="8" rx="2" />
    <rect x="13" y="13" width="8" height="8" rx="2" />
    <path d="M11 7h3a3 3 0 0 1 3 3v3" />
  </svg>
);

/** "Add widget" (W): a disclosure listing every widget type with what it does. */
export function WidgetMenu() {
  const open = useUiStore((s) => s.widgetMenuOpen);
  const containerRef = useRef<HTMLDivElement>(null);
  const close = () => {
    uiStore.getState().setWidgetMenuOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    containerRef.current?.querySelector<HTMLButtonElement>('[role="menu"] button')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          close();
        }
      }}
    >
      <ToolbarButton
        label="Add widget"
        shortcut="W"
        expanded={open}
        controls="widget-menu"
        onClick={() => {
          uiStore.getState().setWidgetMenuOpen(!open);
        }}
      >
        <PlugIcon />
      </ToolbarButton>
      {open && (
        <div
          id="widget-menu"
          role="menu"
          aria-label="Widgets"
          className={`absolute top-0 left-full ml-3 w-80 rounded-2xl p-2 ${GLASS_SURFACE}`}
        >
          <p className="px-2 pt-1 pb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            Live widgets
          </p>
          {WIDGET_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                addWidget(type);
              }}
              className="flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:hover:bg-white/10"
            >
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                <WidgetIcon type={type} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {WIDGET_META[type].name}
                </span>
                <span className="block text-xs text-slate-600 dark:text-slate-300">
                  {WIDGET_META[type].description}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
