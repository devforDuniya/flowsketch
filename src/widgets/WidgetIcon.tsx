import type { WidgetType } from './types';

const PATHS: Record<WidgetType, string> = {
  calculator:
    'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01',
  number: 'M4 12h16M7 8v8M17 9l3 3-3 3M7 4v2M7 18v2',
  text: 'M5 6h14M5 10h14M5 14h9M5 18h6',
  script: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13 5l-2 14',
  display: 'M3 5h18v11H3zM8 20h8M12 16v4',
  chart: 'M4 20V4M4 20h16M7 15l4-5 3 3 5-7',
  html: 'M4 5h16v14H4zM4 9h16M8 13l-2 2 2 2M16 13l2 2-2 2',
  url: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
};

export function WidgetIcon({ type, size = 16 }: { type: WidgetType; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[type]} />
    </svg>
  );
}
