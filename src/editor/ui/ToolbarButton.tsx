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
        'grid size-9 place-items-center rounded-xl text-ink-700 transition-colors',
        'hover:bg-ink-900/5 dark:text-ink-200 dark:hover:bg-white/10',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ember-600',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
        // A toggle's "on" state must be obvious at a glance, not just a faint tint.
        pressed
          ? 'bg-ember-100 text-ember-700 inset-ring inset-ring-ember-300 hover:bg-ember-100 dark:bg-ember-500/25 dark:text-ember-100 dark:inset-ring-ember-400/40'
          : '',
      ].join(' ')}
    >
      {children}
    </button>
  );
}
