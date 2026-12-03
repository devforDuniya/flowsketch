import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { placeBeside } from '../editor/ui/anchoredPosition';
import { POPOVER_SURFACE } from '../editor/ui/glass';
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

/**
 * "Add widget" (W): a menu describing each widget type.
 *
 * Rendered in a portal with fixed positioning, placed beside its button but
 * clamped to the viewport and scrollable, because the rail is vertically
 * centred and the list is taller than short windows. (Inside the rail it
 * also couldn't blur the canvas: the rail's backdrop-filter makes it a
 * backdrop root.) Arrow keys, Home and End move between items.
 */
export function WidgetMenu() {
  const open = useUiStore((s) => s.widgetMenuOpen);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const close = () => {
    uiStore.getState().setWidgetMenuOpen(false);
  };

  // Position before paint, and again whenever the window changes size.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = anchorRef.current?.getBoundingClientRect();
      const menu = menuRef.current;
      if (!anchor || !menu) return;
      const { top, left, maxHeight } = placeBeside(
        anchor,
        { width: menu.offsetWidth, height: menu.scrollHeight },
        { width: window.innerWidth, height: window.innerHeight },
      );
      Object.assign(menu.style, {
        top: `${top}px`,
        left: `${left}px`,
        maxHeight: `${maxHeight}px`,
      });
    };
    place();
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (anchorRef.current?.contains(event.target) || menuRef.current?.contains(event.target))
        return;
      close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []),
    ];
    const index = items.findIndex((item) => item === document.activeElement);
    const focus = (i: number) => {
      items[(i + items.length) % items.length]?.focus();
    };
    if (event.key === 'ArrowDown') focus(index + 1);
    else if (event.key === 'ArrowUp') focus(index - 1);
    else if (event.key === 'Home') focus(0);
    else if (event.key === 'End') focus(items.length - 1);
    else if (event.key === 'Escape') {
      close();
      anchorRef.current?.querySelector('button')?.focus();
    } else return;
    // Handled: keep the editor's own shortcuts (Escape, arrows nudging nodes) out of it.
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div ref={anchorRef}>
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
      {open &&
        createPortal(
          <div
            ref={menuRef}
            id="widget-menu"
            role="menu"
            aria-label="Widgets"
            onKeyDown={onMenuKeyDown}
            className={`fixed z-50 w-80 overflow-y-auto overscroll-contain rounded-2xl p-2 ${POPOVER_SURFACE}`}
            // Off-screen until the layout effect places it (before first paint).
            style={{ top: -9999, left: -9999 }}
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
                className="flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left hover:bg-slate-900/5 focus-visible:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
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
          </div>,
          document.body,
        )}
    </div>
  );
}
