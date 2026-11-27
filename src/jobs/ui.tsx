import { useEffect, useRef, type ButtonHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { isFresh, plural, salaryText, typeLabel, type AppStatus, type Company, type Job } from './data';
import { useJobs, type Tab, type Toast } from './store';

/* ---------- Иконки (линейные, currentColor) ---------- */

function I({ size = 20, children, fill = false }: { size?: number; children: ReactNode; fill?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={fill ? 0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const Icon = {
  back: (s?: number) => <I size={s}><path d="M15 6l-6 6 6 6" /></I>,
  search: (s?: number) => <I size={s}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></I>,
  briefcase: (s?: number) => <I size={s}><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" /><path d="M3 12h18" /></I>,
  send: (s?: number) => <I size={s}><path d="M4 12l16-8-6 16-2.5-6.5z" /><path d="M11.5 13.5L20 4" /></I>,
  plus: (s?: number) => <I size={s}><path d="M12 5v14M5 12h14" /></I>,
  list: (s?: number) => <I size={s}><path d="M8 6h12M8 12h12M8 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></I>,
  bookmark: (s?: number, on = false) =>
    on ? (
      <I size={s} fill><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" /></I>
    ) : (
      <I size={s}><path d="M6 4h12v16l-6-4-6 4z" /></I>
    ),
  pin: (s?: number) => <I size={s}><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></I>,
  clock: (s?: number) => <I size={s}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></I>,
  users: (s?: number) => <I size={s}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7" /><path d="M18 14c2.2.6 3.5 2.8 3.5 6" /></I>,
  check: (s?: number) => <I size={s}><path d="M5 12.5l4.5 4.5L19 7.5" /></I>,
  close: (s?: number) => <I size={s}><path d="M6 6l12 12M18 6L6 18" /></I>,
  phone: (s?: number) => <I size={s}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" /></I>,
  edit: (s?: number) => <I size={s}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13 7l4 4" /></I>,
  money: (s?: number) => <I size={s}><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></I>,
};

/* ---------- Каркас ---------- */

export function Screen({ children, tabbar = false, className = '' }: { children: ReactNode; tabbar?: boolean; className?: string }) {
  return (
    <div className={`jb-screen ${className}`}>
      <div className="jb-screen__body">{children}</div>
      {tabbar && <TabBar />}
    </div>
  );
}

export function Header({ title, right }: { title?: ReactNode; right?: ReactNode }) {
  const { back } = useJobs();
  return (
    <div className="jb-header">
      <button type="button" className="jb-iconbtn" onClick={back} aria-label="Назад" title="Назад (Esc)">
        {Icon.back(22)}
      </button>
      <h1 className="jb-header__title">{title}</h1>
      <span className="jb-header__right">{right}</span>
    </div>
  );
}

export function Footer({ children }: { children: ReactNode }) {
  return <div className="jb-footer">{children}</div>;
}

export function TabBar() {
  const { tab, goTab, badges } = useJobs();
  // «Отклики» — непросмотренные приглашения и отказы (гаснет при открытии вкладки или вакансии);
  // «Мои вакансии» — новые отклики (MyJobScreen помечает их просмотренными)
  const items: { id: Tab; label: string; icon: ReactNode; badge?: number; badgeHint?: string }[] = [
    { id: 'feed', label: 'Вакансии', icon: Icon.briefcase(22) },
    { id: 'applications', label: 'Отклики', icon: Icon.send(22), badge: badges.applications, badgeHint: 'новых ответов' },
    { id: 'create', label: 'Разместить', icon: Icon.plus(22) },
    { id: 'mine', label: 'Мои вакансии', icon: Icon.list(22), badge: badges.mine, badgeHint: 'новых откликов' },
  ];
  return (
    <nav className="jb-tabbar" aria-label="Разделы">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          className={`jb-tab ${tab === it.id ? 'jb-tab--active' : ''}`}
          aria-current={tab === it.id ? 'page' : undefined}
          aria-label={it.badge ? `${it.label}, ${it.badgeHint}: ${it.badge}` : undefined}
          onClick={() => goTab(it.id)}
        >
          <span className="jb-tab__icon">
            {it.icon}
            {!!it.badge && (
              <span className="jb-tab__badge" aria-hidden>
                {it.badge > 9 ? '9+' : it.badge}
              </span>
            )}
          </span>
          {it.label}
        </button>
      ))}
    </nav>
  );
}

/* ---------- Тост ---------- */

/**
 * Живой регион всегда в DOM — скринридер объявляет каждое сообщение.
 * Тост внизу над таб-баром/кнопкой и не перехватывает клики (pointer-events: none).
 */
export function ToastView({ toast }: { toast: Toast | null }) {
  return (
    <div className="jb-toast-region" role="status" aria-live="polite" aria-atomic="true">
      {toast && (
        <div key={toast.id} className="jb-toast">
          <span className="jb-toast__icon">{Icon.check(14)}</span>
          <span className="jb-toast__text">{toast.text}</span>
        </div>
      )}
    </div>
  );
}

/* ---------- Кнопки ---------- */

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'sm';
  block?: boolean;
}

export function Btn({ variant = 'primary', size = 'md', block = false, className = '', type = 'button', ...rest }: BtnProps) {
  return <button type={type} className={`jb-btn jb-btn--${variant} jb-btn--${size} ${block ? 'jb-btn--block' : ''} ${className}`} {...rest} />;
}

/* ---------- Логотип компании и аватар ---------- */

export function Logo({ company, size = 48 }: { company?: Pick<Company, 'name' | 'color'>; size?: number }) {
  return (
    <span
      className="jb-logo"
      style={{ width: size, height: size, background: company?.color ?? '#94a3b8', fontSize: Math.round(size * 0.42), borderRadius: Math.round(size / 5) }}
      aria-hidden
    >
      {company?.name[0]?.toUpperCase() ?? '?'}
    </span>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span className="jb-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} aria-hidden>
      {initials}
    </span>
  );
}

/* ---------- Карточка вакансии в списке ---------- */

const MY_STATUS: Record<AppStatus, { label: string; mod: string }> = {
  sent: { label: 'Вы откликнулись', mod: 'applied' },
  viewed: { label: 'Отклик просмотрен', mod: 'applied' },
  invited: { label: 'Приглашение', mod: 'invited' },
  rejected: { label: 'Отказ', mod: 'rejected' },
};

/**
 * Строка ленты: должность → компания → район и занятость → зарплата и статусы → свежесть.
 * Закладка — отдельная кнопка справа на уровне заголовка.
 */
export function JobCard({ job, onOpen }: { job: Job; onOpen: () => void }) {
  const { company, state, toggleSave, me } = useJobs();
  const c = company(job.companyId);
  const saved = state.saved.includes(job.id);
  const fresh = !job.closed && isFresh(job);
  const own = job.ownerNick === me.nick;
  const myApp = own ? undefined : state.applications.find((a) => a.jobId === job.id && a.nick === me.nick);
  const status = myApp ? MY_STATUS[myApp.status] : undefined;
  const salary = salaryText(job);
  const applicants = `${job.applicantsCount} ${plural(job.applicantsCount, 'отклик', 'отклика', 'откликов')}`;
  const a11y = [job.title, c?.name, salary, job.district, typeLabel(job.type), job.closed ? 'набор закрыт' : status?.label, own ? 'ваша вакансия' : '', job.posted]
    .filter(Boolean)
    .join(', ');

  return (
    <article className={`jb-jobcard ${job.closed ? 'jb-jobcard--closed' : ''}`}>
      <button type="button" className="jb-jobcard__main" onClick={onOpen} aria-label={a11y}>
        <Logo company={c} size={44} />
        <span className="jb-jobcard__text">
          <span className="jb-jobcard__title">{job.title}</span>
          <span className="jb-jobcard__company">{c?.name}</span>
          <span className="jb-jobcard__meta">
            <span className="jb-jobcard__metaitem">
              {Icon.pin(13)}
              {job.district}
            </span>
            <span className="jb-jobcard__metaitem">{typeLabel(job.type)}</span>
          </span>
          <span className="jb-jobcard__chips">
            <span className="jb-chip jb-chip--salary">{salary}</span>
            {job.closed && <span className="jb-chip jb-chip--muted">Набор закрыт</span>}
            {!job.closed && status && <span className={`jb-chip jb-chip--${status.mod}`}>{status.label}</span>}
            {own && <span className="jb-chip jb-chip--own">Ваша вакансия</span>}
          </span>
          <span className="jb-jobcard__foot">
            {fresh && <span className="jb-jobcard__new">Новая</span>}
            <span>{job.posted}</span>
            <span className="jb-jobcard__sep" aria-hidden>
              ·
            </span>
            <span>{applicants}</span>
          </span>
        </span>
      </button>
      <button
        type="button"
        className={`jb-iconbtn jb-jobcard__save ${saved ? 'jb-iconbtn--on' : ''}`}
        onClick={() => toggleSave(job.id)}
        aria-pressed={saved}
        aria-label={saved ? `Убрать «${job.title}» из сохранённых` : `Сохранить «${job.title}»`}
        title={saved ? 'В сохранённых' : 'Сохранить'}
      >
        {Icon.bookmark(20, saved)}
      </button>
    </article>
  );
}

/* ---------- Поля ---------- */

export function Field({ label, hint, htmlFor, children }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="jb-field">
      <label className="jb-field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <span className="jb-field__hint">{hint}</span>}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  // радиогруппа по WAI-ARIA: в Tab-порядке только выбранный пункт, стрелки переключают
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step || !options.length) return;
    e.preventDefault();
    const i = Math.max(0, options.findIndex((o) => o.id === value));
    const next = options[(i + step + options.length) % options.length];
    onChange(next.id);
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-id="${next.id}"]`)?.focus();
  };
  return (
    <div className="jb-seg" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          data-id={o.id}
          aria-checked={value === o.id}
          tabIndex={value === o.id ? 0 : -1}
          className={`jb-seg__item ${value === o.id ? 'jb-seg__item--on' : ''}`}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Шторка ---------- */

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Модальная шторка: при открытии фокус переходит в неё, при закрытии возвращается
 * на кнопку, которая её открыла; Tab не выходит за пределы. Esc обрабатывает JobsApp.
 */
export function SheetFrame({ children, label, onClose }: { children: ReactNode; label: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => {
      if (prev?.isConnected) prev.focus({ preventScroll: true });
    };
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !ref.current) return;
    const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === ref.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="jb-sheet-wrap">
      <button type="button" className="jb-sheet-backdrop" onClick={onClose} aria-label="Закрыть" tabIndex={-1} />
      <div ref={ref} className="jb-sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={onKeyDown}>
        <span className="jb-sheet__grip" aria-hidden />
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="jb-empty">
      <span className="jb-empty__icon" aria-hidden>
        {icon}
      </span>
      <h2 className="jb-empty__title">{title}</h2>
      <p className="jb-empty__text">{text}</p>
      {action}
    </div>
  );
}
