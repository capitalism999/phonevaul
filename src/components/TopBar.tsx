import type { ReactNode } from 'react';

/** Верхняя панель вложенных экранов: кнопка «назад» и заголовок */
export function TopBar({
  title,
  onBack,
  right,
}: {
  title?: ReactNode;
  onBack: () => void;
  right?: ReactNode;
}) {
  return (
    <div className="topbar">
      <button className="back-btn" onClick={onBack} aria-label="Назад" title="Назад (Esc)">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 5-7 7 7 7" />
        </svg>
      </button>
      {title && <h1 className="topbar__title">{title}</h1>}
      {right && <div className="topbar__right">{right}</div>}
    </div>
  );
}
