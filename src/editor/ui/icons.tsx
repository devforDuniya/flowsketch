import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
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
      {children}
    </svg>
  );
}

export const ZoomOutIcon = () => (
  <Icon>
    <path d="M5 12h14" />
  </Icon>
);

export const ZoomInIcon = () => (
  <Icon>
    <path d="M5 12h14M12 5v14" />
  </Icon>
);

/** "1:1" reads unambiguously as "actual size"; a magnifier looked like a second zoom-out. */
export const ResetZoomIcon = () => (
  <span aria-hidden="true" className="text-xs font-semibold tracking-tight">
    1:1
  </span>
);

export const FitIcon = () => (
  <Icon>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </Icon>
);

export const SnapIcon = () => (
  <Icon>
    <path d="M4 4h.01M12 4h.01M20 4h.01M4 12h.01M12 12h.01M20 12h.01M4 20h.01M12 20h.01M20 20h.01" />
    <rect x="9" y="9" width="6" height="6" rx="1" />
  </Icon>
);

export const LogoMark = () => (
  <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <rect width="32" height="32" rx="8" fill="#e5521f" />
    <rect x="5" y="6" width="10" height="8" rx="2" fill="#fff8f2" />
    <rect x="17" y="18" width="10" height="8" rx="2" fill="#fff8f2" />
    <path d="M15 10c6 0 2 12 2 12" fill="none" stroke="#3b1007" strokeWidth="2" />
  </svg>
);

export const KeyboardIcon = () => (
  <Icon>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
  </Icon>
);

export const ImportIcon = () => (
  <Icon>
    <path d="M12 15V3M7 8l5-5 5 5M5 21h14" />
  </Icon>
);

export const ExportIcon = () => (
  <Icon>
    <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
  </Icon>
);

export const HomeIcon = () => (
  <Icon>
    <path d="M3 11l9-7 9 7" />
    <path d="M5 10v10h5v-6h4v6h5V10" />
  </Icon>
);

export const GuideIcon = () => (
  <Icon>
    <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
    <path d="M4 21a2 2 0 0 1 2-2h13v2H6" />
    <path d="M9 8h6M9 12h4" />
  </Icon>
);

export const UndoIcon = () => (
  <Icon>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Icon>
);

export const RedoIcon = () => (
  <Icon>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </Icon>
);

export const ClearIcon = () => (
  <Icon>
    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
    <path d="M10 11v5M14 11v5" />
  </Icon>
);

export const AddNodeIcon = () => (
  <Icon>
    <rect x="3" y="7" width="13" height="10" rx="2.5" />
    <path d="M20 4v6M17 7h6" />
  </Icon>
);
