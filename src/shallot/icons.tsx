/* Иконки Shallot — линейные, цвет из currentColor */
import type { ReactNode } from 'react';

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function I({ size = 20, children }: { size?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...base}>
      {children}
    </svg>
  );
}

export const Ico = {
  back: (s?: number) => <I size={s}><path d="M15 6l-6 6 6 6" /></I>,
  search: (s?: number) => <I size={s}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></I>,
  market: (s?: number) => <I size={s}><path d="M4 9l1.5-5h13L20 9" /><path d="M4 9h16v11H4z" /><path d="M10 20v-6h4v6" /></I>,
  bag: (s?: number) => <I size={s}><path d="M6 7h12l-1 13H7z" /><path d="M9 7a3 3 0 0 1 6 0" /></I>,
  shop: (s?: number) => <I size={s}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 10h16" /><path d="M10 10v10" /></I>,
  user: (s?: number) => <I size={s}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></I>,
  wallet: (s?: number) => <I size={s}><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M3 10h18" /><path d="M16 15h2" /></I>,
  warn: (s?: number) => <I size={s}><path d="M12 3l9.5 17h-19z" /><path d="M12 10v4" /><path d="M12 17.5v.01" /></I>,
  send: (s?: number) => <I size={s}><path d="M12 19V5" /><path d="M6 11l6-6 6 6" /></I>,
  edit: (s?: number) => <I size={s}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13 7l4 4" /></I>,
  trash: (s?: number) => <I size={s}><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></I>,
  plus: (s?: number) => <I size={s}><path d="M12 5v14M5 12h14" /></I>,
  box: (s?: number) => <I size={s}><path d="M3 7l9-4 9 4-9 4z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></I>,
  rocket: (s?: number) => <I size={s}><path d="M5 19l3-1 8-8a4 4 0 0 0-6-6l-8 8-1 3z" /><path d="M14 6l4 4" /></I>,
  gear: (s?: number) => <I size={s}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></I>,
  image: (s?: number) => <I size={s}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-8 8" /></I>,
  lock: (s?: number) => <I size={s}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></I>,
  copy: (s?: number) => <I size={s}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></I>,
  phone: (s?: number) => <I size={s}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" /></I>,
  chat: (s?: number) => <I size={s}><path d="M4 5h16v11H9l-5 4z" /><path d="M8 10h8M8 13h5" /></I>,
  bell: (s?: number) => <I size={s}><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 20a2 2 0 0 0 4 0" /></I>,
  check: (s?: number) => <I size={s}><path d="M5 12.5l4.5 4.5L19 7.5" /></I>,
  grip: (s?: number) => <I size={s}><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" /></I>,
  noSearch: (s?: number) => <I size={s}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /><path d="M8.5 8.5l5 5M13.5 8.5l-5 5" /></I>,
};

export function Star({ size = 14, filled = true }: { size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={filled ? 0 : 1.6}>
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
    </svg>
  );
}
