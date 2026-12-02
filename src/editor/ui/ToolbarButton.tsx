import type { ReactNode } from 'react';

interface ToolbarButtonProps {
  label: string;
  /** Shown in the native tooltip, e.g. "G". */
  shortcut?: string;
  onClick: () => void;
  disabled?: boolean;
  /** For toggle buttons; renders aria-pressed. */
  pressed?: boolean;
  children: ReactNode;
}

export function ToolbarButton({
  label,
  shortcut,
  onClick,
  disabled = false,
  pressed,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      onClick={onClick}
      className={[
        'grid size-9 place-items-center rounded-xl text-slate-700 transition-colors',
        'hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
        pressed
          ? 'bg-indigo-600/15 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200'
          : '',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
