import type { ReactNode } from 'react';

interface ToolbarButtonProps {
  label: string;
  /** Shown in the native tooltip, e.g. "G". */
  shortcut?: string;
  onClick: () => void;
  disabled?: boolean;
  /** For toggle buttons; renders aria-pressed. */
  pressed?: boolean;
  /** For disclosure buttons; renders aria-expanded and aria-controls. */
  expanded?: boolean;
  controls?: string;
  children: ReactNode;
}

export function ToolbarButton({
  label,
  shortcut,
  onClick,
  disabled = false,
  pressed,
  expanded,
  controls,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-controls={controls}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      onClick={onClick}
      className={[
        'grid size-9 place-items-center rounded-xl text-slate-700 transition-colors',
        'hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
        // A toggle's "on" state must be obvious at a glance, not just a faint tint.
        pressed
          ? 'bg-indigo-100 text-indigo-700 inset-ring inset-ring-indigo-300 hover:bg-indigo-100 dark:bg-indigo-500/25 dark:text-indigo-100 dark:inset-ring-indigo-400/40'
          : '',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
