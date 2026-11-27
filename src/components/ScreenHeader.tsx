import type { ReactNode } from 'react';

interface ScreenHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
}

/** Заголовок экрана: «Ваша сид-фраза», «Вход в кошелек», «Получить USDL» */
export function ScreenHeader({ eyebrow, title, description }: ScreenHeaderProps) {
  return (
    <div className="screen-header">
      {eyebrow && <p className="t-mono-tight screen-header__eyebrow">{eyebrow}</p>}
      <h1 className="t-title">{title}</h1>
      {description && <p className="t-body">{description}</p>}
    </div>
  );
}
