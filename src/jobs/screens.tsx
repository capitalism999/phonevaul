import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CATEGORIES,
  CURRENCY,
  DISTRICTS,
  JOB_TYPES,
  LOGO_COLORS,
  PERIODS,
  STATUS_LABEL,
  plural,
  salaryText,
  typeLabel,
  type AppStatus,
  type Application,
  type Job,
  type JobType,
  type SalaryPeriod,
} from './data';
import { useJobs, type JobDraft } from './store';
import { Avatar, Btn, Empty, Field, Footer, Header, Icon, JobCard, Logo, Screen, Segmented, SheetFrame } from './ui';

/* ---------- общие помощники ---------- */

const byFresh = (a: Job, b: Job) => Number(!!a.closed) - Number(!!b.closed) || b.postedAt - a.postedAt;
const appsWord = (n: number) => plural(n, 'отклик', 'отклика', 'откликов');
const jobsWord = (n: number) => plural(n, 'вакансия', 'вакансии', 'вакансий');

/** Подпись над нижней кнопкой: объясняет, почему кнопка неактивна, или что произойдёт */
function FootNote({ children }: { children: ReactNode }) {
  return <p className="jb-ux-footnote">{children}</p>;
}

/** Заголовок группы в карточке-списке: название + счётчик + необязательное действие справа */
function ListHead({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="jb-list__head">
      <div className="jb-ux-headrow">
        <h2 className="jb-section-title">{title}</h2>
        {action}
      </div>
      {sub && <span className="jb-muted jb-small">{sub}</span>}
    </div>
  );
}

/** Подсказка под полем: слева текст/ошибка, справа счётчик символов */
function HintRow({ left, right, error }: { left?: ReactNode; right?: ReactNode; error?: boolean }) {
  return (
    <span className="jb-ux-hintrow">
      <span className={error ? 'jb-field__hint--error' : undefined}>{left}</span>
      {right !== undefined && <span className="jb-ux-counter">{right}</span>}
    </span>
  );
}

/* =====================================================================
   Лента вакансий
   ===================================================================== */

type Filter = 'all' | JobType;
const FILTERS: { id: Filter; label: string }[] = [{ id: 'all', label: 'Все' }, ...JOB_TYPES.map((t) => ({ id: t.id as Filter, label: t.label }))];

export function FeedScreen() {
  const { state, me, push, company } = useJobs();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showClosed, setShowClosed] = useState(false);

  const needle = q.trim().toLowerCase();
  const matchesQuery = useMemo(
    () => (j: Job) => {
      if (!needle) return true;
      const c = company(j.companyId);
      return [j.title, j.category, j.district, typeLabel(j.type), c?.name ?? ''].some((s) => s.toLowerCase().includes(needle));
    },
    [needle, company],
  );

  const byQuery = useMemo(() => state.jobs.filter(matchesQuery), [state.jobs, matchesQuery]);
  const list = useMemo(() => byQuery.filter((j) => filter === 'all' || j.type === filter).sort(byFresh), [byQuery, filter]);
  // счётчики на фильтрах — сколько открытых вакансий будет после нажатия
  const countFor = (f: Filter) => byQuery.filter((j) => !j.closed && (f === 'all' || j.type === f)).length;

  const open = list.filter((j) => !j.closed);
  const closed = list.filter((j) => j.closed);
  const filtered = !!needle || filter !== 'all';
  const reset = () => {
    setQ('');
    setFilter('all');
  };

  return (
    <Screen tabbar>
      <div className="jb-topbar">
        <button className="jb-topbar__me" onClick={() => push({ name: 'profile' })} aria-label="Мой профиль" title="Мой профиль">
          <Avatar name={me.name} size={34} />
        </button>
        <label className="jb-search">
          {Icon.search(18)}
          <input className="jb-search__input" placeholder="Должность, компания, район" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && (
            <button className="jb-search__clear" onClick={() => setQ('')} aria-label="Очистить поиск">
              {Icon.close(16)}
            </button>
          )}
        </label>
      </div>

      <div className="jb-chips jb-pad" role="tablist" aria-label="Тип занятости">
        {FILTERS.map((f) => {
          const n = countFor(f.id);
          return (
            <button key={f.id} role="tab" aria-selected={filter === f.id} className={`jb-filter ${filter === f.id ? 'jb-filter--on' : ''}`} onClick={() => setFilter(f.id)}>
              {f.label}
              <span className="jb-ux-chipcount">{n}</span>
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <section className="jb-card">
          <Empty
            icon={Icon.search(26)}
            title="Ничего не нашлось"
            text={needle ? `По запросу «${q.trim()}» вакансий нет. Попробуйте другое слово${filter !== 'all' ? ' или уберите фильтр' : ''}.` : 'В этой категории сейчас нет вакансий.'}
            action={
              <Btn size="sm" variant="secondary" onClick={reset}>
                Сбросить поиск
              </Btn>
            }
          />
        </section>
      ) : (
        <>
          <section className="jb-card jb-list">
            <ListHead
              title={filtered ? `Найдено: ${open.length}` : 'Свежие вакансии'}
              sub={filtered ? `${open.length} ${plural(open.length, 'открытая', 'открытые', 'открытых')}${closed.length ? ` · ${closed.length} закрыто` : ''}` : `${open.length} ${plural(open.length, 'открытая вакансия', 'открытые вакансии', 'открытых вакансий')} в городе`}
              action={
                filtered && (
                  <button className="jb-link jb-small" onClick={reset}>
                    Сбросить
                  </button>
                )
              }
            />
            {open.length === 0 ? (
              <p className="jb-ux-inline-empty">Открытых вакансий нет — ниже только закрытые.</p>
            ) : (
              open.map((j) => <JobCard key={j.id} job={j} onOpen={() => push({ name: 'job', jobId: j.id })} />)
            )}
          </section>

          {closed.length > 0 && (
            <section className="jb-card jb-list">
              <button className="jb-ux-collapse" onClick={() => setShowClosed((v) => !v)} aria-expanded={showClosed}>
                <span className="jb-approw__text">
                  <span className="jb-strong">Набор закрыт · {closed.length}</span>
                  <span className="jb-muted jb-small">Откликнуться уже нельзя</span>
                </span>
                <span className="jb-ux-collapse__action">{showClosed ? 'Скрыть' : 'Показать'}</span>
              </button>
              {showClosed && closed.map((j) => <JobCard key={j.id} job={j} onOpen={() => push({ name: 'job', jobId: j.id })} />)}
            </section>
          )}
        </>
      )}
    </Screen>
  );
}

/* =====================================================================
   Вакансия
   ===================================================================== */

export function JobScreen({ jobId }: { jobId: string }) {
  const { state, me, company, push, toggleSave, showToast } = useJobs();
  const job = state.jobs.find((j) => j.id === jobId);
  if (!job) return <MissingJob />;

  const c = company(job.companyId);
  const saved = state.saved.includes(job.id);
  const own = job.ownerNick === me.nick;
  const mine = state.applications.find((a) => a.jobId === job.id && a.nick === me.nick);
  const others = state.jobs.filter((j) => j.companyId === job.companyId && j.id !== job.id && !j.closed).length;

  const onSave = () => {
    toggleSave(job.id);
    showToast(saved ? 'Убрано из сохранённых' : 'Сохранено — смотрите в «Откликах»');
  };

  return (
    <Screen>
      <Header
        right={
          <button className={`jb-iconbtn ${saved ? 'jb-iconbtn--on' : ''}`} onClick={onSave} aria-pressed={saved} aria-label={saved ? 'Убрать из сохранённых' : 'Сохранить'} title={saved ? 'Убрать из сохранённых' : 'Сохранить'}>
            {Icon.bookmark(22, saved)}
          </button>
        }
      />

      <div className="jb-stack">
        <section className="jb-card jb-jobhead">
          <Logo company={c} size={56} />
          <h1 className="jb-title">{job.title}</h1>
          <button className="jb-link" onClick={() => push({ name: 'company', companyId: job.companyId })}>
            {c?.name}
          </button>
          {job.closed && <span className="jb-ux-tag jb-ux-tag--muted">Набор закрыт</span>}
          <div className="jb-facts">
            <span className="jb-fact">
              {Icon.money(18)}
              <b>{salaryText(job)}</b>
            </span>
            <span className="jb-fact">
              {Icon.briefcase(18)}
              {typeLabel(job.type)} · {job.category}
            </span>
            <span className="jb-fact">
              {Icon.pin(18)}
              {job.district}
            </span>
            <span className="jb-fact">
              {Icon.clock(18)}
              {job.posted} · {job.applicantsCount} {appsWord(job.applicantsCount)}
            </span>
          </div>
          {mine && !own && <ApplicationStatus app={mine} />}
        </section>

        <section className="jb-card jb-section">
          <h2 className="jb-section-title">О вакансии</h2>
          <p className="jb-text">{job.desc}</p>
        </section>

        {job.requirements.length > 0 && (
          <section className="jb-card jb-section">
            <h2 className="jb-section-title">Требования</h2>
            <ul className="jb-reqs">
              {job.requirements.map((r) => (
                <li key={r}>
                  <span className="jb-reqs__icon">{Icon.check(16)}</span>
                  {r}
                </li>
              ))}
            </ul>
          </section>
        )}

        {c && (
          <section className="jb-card jb-section">
            <h2 className="jb-section-title">О компании</h2>
            <button className="jb-companyrow" onClick={() => push({ name: 'company', companyId: c.id })}>
              <Logo company={c} size={44} />
              <span className="jb-companyrow__text">
                <span className="jb-strong">{c.name}</span>
                <span className="jb-muted jb-small">
                  {c.followers.toLocaleString('ru-RU')} {plural(c.followers, 'подписчик', 'подписчика', 'подписчиков')}
                  {others > 0 && ` · ещё ${others} ${jobsWord(others)}`}
                </span>
              </span>
            </button>
            <p className="jb-text">{c.about}</p>
          </section>
        )}
      </div>

      <Footer>
        <JobFooter job={job} own={own} mine={mine} others={others} />
      </Footer>
    </Screen>
  );
}

/** Нижняя панель вакансии: одно главное действие под каждое состояние, без «мёртвых» неактивных кнопок */
function JobFooter({ job, own, mine, others }: { job: Job; own: boolean; mine?: Application; others: number }) {
  const { state, push, goTab, openSheet, withdraw } = useJobs();
  const [confirm, setConfirm] = useState(false);

  if (own) {
    const fresh = state.applications.filter((a) => a.jobId === job.id && a.status === 'sent').length;
    return (
      <div className="jb-ux-footstack">
        <FootNote>
          Это ваша вакансия{fresh > 0 ? ` · ${fresh} ${plural(fresh, 'новый отклик', 'новых отклика', 'новых откликов')}` : ''}
        </FootNote>
        <Btn block onClick={() => push({ name: 'myJob', jobId: job.id })}>
          Управлять вакансией
        </Btn>
      </div>
    );
  }

  if (mine && (mine.status === 'sent' || mine.status === 'viewed')) {
    if (confirm)
      return (
        <div className="jb-ux-footstack">
          <FootNote>Отозвать отклик? Работодатель больше его не увидит.</FootNote>
          <div className="jb-two">
            <Btn variant="ghost" onClick={() => setConfirm(false)}>
              Отмена
            </Btn>
            <Btn variant="danger" onClick={() => withdraw(mine.id)}>
              Отозвать
            </Btn>
          </div>
        </div>
      );
    return (
      <Btn block variant="secondary" onClick={() => setConfirm(true)}>
        Отозвать отклик
      </Btn>
    );
  }

  if (mine) {
    // решение принято — дальше ничего сделать нельзя, ведём к следующему шагу
    return mine.status === 'invited' ? (
      <Btn block variant="secondary" onClick={() => goTab('applications')}>
        Все мои отклики
      </Btn>
    ) : (
      <Btn block variant="secondary" onClick={() => goTab('feed')}>
        Смотреть другие вакансии
      </Btn>
    );
  }

  if (job.closed) {
    return (
      <div className="jb-ux-footstack">
        <FootNote>Работодатель больше не принимает отклики.</FootNote>
        {others > 0 ? (
          <Btn block variant="secondary" onClick={() => push({ name: 'company', companyId: job.companyId })}>
            Другие вакансии компании · {others}
          </Btn>
        ) : (
          <Btn block variant="secondary" onClick={() => goTab('feed')}>
            Смотреть другие вакансии
          </Btn>
        )}
      </div>
    );
  }

  return (
    <Btn block onClick={() => openSheet({ kind: 'apply', jobId: job.id })}>
      Откликнуться
    </Btn>
  );
}

function MissingJob() {
  const { back } = useJobs();
  return (
    <Screen>
      <Header />
      <Empty icon={Icon.briefcase(26)} title="Вакансия удалена" text="Автор снял её с публикации." action={<Btn onClick={back}>Назад</Btn>} />
    </Screen>
  );
}

const STATUS_HINT: Record<AppStatus, string> = {
  sent: 'Отклик отправлен — работодатель ещё не открывал его.',
  viewed: 'Работодатель посмотрел ваш отклик и скоро примет решение.',
  invited: 'Вас пригласили! Ждите звонка на номер',
  rejected: 'К сожалению, работодатель выбрал другого кандидата.',
};

function ApplicationStatus({ app }: { app: Application }) {
  return (
    <div className={`jb-callout jb-callout--${app.status}`}>
      <span className="jb-ux-callout-top">
        <StatusPill status={app.status} />
        <span className="jb-muted jb-small">отклик {app.when}</span>
      </span>
      <span>
        {STATUS_HINT[app.status]}
        {app.status === 'invited' && <b className="jb-ux-nowrap"> {app.phone}</b>}
      </span>
    </div>
  );
}

export function StatusPill({ status }: { status: AppStatus }) {
  return <span className={`jb-status jb-status--${status}`}>{STATUS_LABEL[status]}</span>;
}

/* =====================================================================
   Компания
   ===================================================================== */

export function CompanyScreen({ companyId }: { companyId: string }) {
  const { state, me, company, push, goTab } = useJobs();
  const c = company(companyId);
  if (!c)
    return (
      <Screen>
        <Header />
        <Empty icon={Icon.briefcase(26)} title="Компания не найдена" text="Возможно, она больше не размещает вакансии." />
      </Screen>
    );

  const isMine = c.id === me.companyId;
  const jobs = state.jobs.filter((j) => j.companyId === c.id).sort(byFresh);
  const open = jobs.filter((j) => !j.closed);
  const closed = jobs.filter((j) => j.closed);

  return (
    <Screen>
      <Header title={c.name} />
      <div className="jb-stack">
        <section className="jb-card jb-companyhead">
          <span className="jb-companyhead__band" style={{ background: c.color }} />
          <span className="jb-companyhead__logo">
            <Logo company={c} size={64} />
          </span>
          <h1 className="jb-title">{c.name}</h1>
          <span className="jb-muted jb-small">
            {c.followers.toLocaleString('ru-RU')} {plural(c.followers, 'подписчик', 'подписчика', 'подписчиков')} · {open.length} {plural(open.length, 'открытая вакансия', 'открытые вакансии', 'открытых вакансий')}
          </span>
          <p className="jb-text">{c.about}</p>
          {isMine && (
            <div className="jb-ux-actions">
              <Btn size="sm" onClick={() => goTab('create')}>
                Разместить вакансию
              </Btn>
              <Btn size="sm" variant="secondary" onClick={() => push({ name: 'profile' })}>
                Изменить профиль
              </Btn>
            </div>
          )}
        </section>

        <section className="jb-card jb-list">
          <ListHead title={`Открытые вакансии · ${open.length}`} />
          {open.length === 0 ? (
            <p className="jb-ux-inline-empty">Сейчас компания никого не ищет.</p>
          ) : (
            open.map((j) => <JobCard key={j.id} job={j} onOpen={() => push({ name: 'job', jobId: j.id })} />)
          )}
        </section>

        {closed.length > 0 && (
          <section className="jb-card jb-list">
            <ListHead title={`Набор закрыт · ${closed.length}`} />
            {closed.map((j) => (
              <JobCard key={j.id} job={j} onOpen={() => push({ name: 'job', jobId: j.id })} />
            ))}
          </section>
        )}
      </div>
    </Screen>
  );
}

/* =====================================================================
   Отклики и сохранённые
   ===================================================================== */

/** приглашения — наверх, отказы — вниз */
const STATUS_ORDER: Record<AppStatus, number> = { invited: 0, viewed: 1, sent: 2, rejected: 3 };

export function ApplicationsScreen() {
  const { state, me, company, push, goTab } = useJobs();
  const [view, setView] = useState<'sent' | 'saved'>('sent');
  const mine = state.applications.filter((a) => a.nick === me.nick).sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
  const saved = state.saved.map((id) => state.jobs.find((j) => j.id === id)).filter((j): j is Job => !!j);
  const invites = mine.filter((a) => a.status === 'invited').length;
  const waiting = mine.filter((a) => a.status === 'sent' || a.status === 'viewed').length;

  const toFeed = (
    <Btn size="sm" variant="secondary" onClick={() => goTab('feed')}>
      Смотреть вакансии
    </Btn>
  );

  return (
    <Screen tabbar>
      <div className="jb-pagehead">
        <h1 className="jb-pagetitle">Отклики</h1>
        <Segmented
          label="Раздел"
          value={view}
          onChange={setView}
          options={[
            { id: 'sent', label: `Мои отклики · ${mine.length}` },
            { id: 'saved', label: `Сохранённые · ${saved.length}` },
          ]}
        />
      </div>

      {view === 'sent' ? (
        mine.length === 0 ? (
          <section className="jb-card">
            <Empty icon={Icon.send(26)} title="Откликов пока нет" text="Откройте вакансию и нажмите «Откликнуться» — статус появится здесь." action={toFeed} />
          </section>
        ) : (
          <section className="jb-card jb-list">
            <ListHead
              title={invites > 0 ? `${invites} ${plural(invites, 'приглашение', 'приглашения', 'приглашений')}` : 'Мои отклики'}
              sub={waiting > 0 ? `${waiting} ${plural(waiting, 'ждёт', 'ждут', 'ждут')} ответа работодателя` : 'По всем откликам есть решение'}
            />
            {mine.map((a) => {
              const job = state.jobs.find((j) => j.id === a.jobId);
              const c = job ? company(job.companyId) : undefined;
              const body = (
                <>
                  <Logo company={c} size={44} />
                  <span className="jb-approw__text">
                    <span className="jb-strong">{job?.title ?? 'Вакансия удалена'}</span>
                    <span className="jb-muted jb-small">{job ? `${c?.name} · ${salaryText(job)}` : 'Автор снял её с публикации'}</span>
                    <span className="jb-muted jb-small">Отклик {a.when}</span>
                  </span>
                  <StatusPill status={a.status} />
                </>
              );
              return job ? (
                <button key={a.id} className="jb-approw" onClick={() => push({ name: 'job', jobId: job.id })}>
                  {body}
                </button>
              ) : (
                <div key={a.id} className="jb-approw jb-ux-approw--gone">
                  {body}
                </div>
              );
            })}
          </section>
        )
      ) : saved.length === 0 ? (
        <section className="jb-card">
          <Empty icon={Icon.bookmark(26)} title="Ничего не сохранено" text="Нажмите на закладку у вакансии, чтобы вернуться к ней позже." action={toFeed} />
        </section>
      ) : (
        <section className="jb-card jb-list">
          <ListHead title="Сохранённые" sub="Нажмите на закладку ещё раз, чтобы убрать" />
          {saved.map((j) => (
            <JobCard key={j.id} job={j} onOpen={() => push({ name: 'job', jobId: j.id })} />
          ))}
        </section>
      )}
    </Screen>
  );
}

/* =====================================================================
   Отклик (шторка)
   ===================================================================== */

const MSG_MAX = 400;
const phoneDigits = (v: string) => v.replace(/\D/g, '').length;
const cleanPhone = (v: string) => v.replace(/[^\d\s-]/g, '').slice(0, 14);

export function ApplySheet({ jobId }: { jobId: string }) {
  const { state, me, company, apply, closeSheet, push } = useJobs();
  const job = state.jobs.find((j) => j.id === jobId);
  const [phone, setPhone] = useState(me.phone);
  const [message, setMessage] = useState(job ? `Здравствуйте! Хочу откликнуться на вакансию «${job.title}».` : '');
  const [touched, setTouched] = useState({ phone: false, message: false });
  if (!job) return null;
  const c = company(job.companyId);

  const phoneErr = phoneDigits(phone) < 4 ? (phone.trim() ? 'Номер слишком короткий' : 'Укажите номер — по нему вам позвонят') : '';
  const msgErr = message.trim().length === 0 ? 'Напишите пару слов работодателю' : '';
  const valid = !phoneErr && !msgErr;
  const phoneChanged = phone.trim() !== me.phone && !phoneErr;

  return (
    <SheetFrame label="Отклик на вакансию" onClose={closeSheet}>
      <div className="jb-sheet__head">
        <Logo company={c} size={40} />
        <span className="jb-approw__text">
          <span className="jb-strong">{job.title}</span>
          <span className="jb-muted jb-small">
            {c?.name} · {salaryText(job)}
          </span>
        </span>
        <button className="jb-iconbtn" onClick={closeSheet} aria-label="Закрыть" title="Закрыть (Esc)">
          {Icon.close(20)}
        </button>
      </div>

      <div className="jb-field">
        <span className="jb-field__label">Работодатель увидит</span>
        <div className="jb-me-card">
          <Avatar name={me.name} size={40} />
          <span className="jb-approw__text">
            <span className="jb-strong">{me.name}</span>
            <span className="jb-muted jb-small">{me.headline || 'Без описания'}</span>
          </span>
          <button
            className="jb-link jb-small"
            onClick={() => {
              closeSheet();
              push({ name: 'profile' });
            }}
          >
            Изменить
          </button>
        </div>
      </div>

      <Field
        label="Телефон для связи"
        htmlFor="jb-phone"
        hint={
          touched.phone && phoneErr ? (
            <HintRow error left={phoneErr} />
          ) : (
            <HintRow left={phoneChanged ? 'Новый номер сохранится в профиле' : 'Из вашего профиля'} />
          )
        }
      >
        <input
          id="jb-phone"
          className="jb-input"
          inputMode="tel"
          placeholder="555-0100"
          value={phone}
          onChange={(e) => setPhone(cleanPhone(e.target.value))}
          onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
        />
      </Field>
      <Field
        label="Сообщение работодателю"
        htmlFor="jb-msg"
        hint={<HintRow error={touched.message && !!msgErr} left={touched.message && msgErr ? msgErr : 'Опыт, когда можете выйти'} right={`${message.length}/${MSG_MAX}`} />}
      >
        <textarea
          id="jb-msg"
          className="jb-input jb-textarea"
          rows={4}
          maxLength={MSG_MAX}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, message: true }))}
        />
      </Field>

      <div className="jb-ux-footstack">
        {!valid && <FootNote>{phoneErr && msgErr ? 'Укажите телефон и сообщение' : phoneErr ? 'Укажите телефон для связи' : 'Добавьте сообщение работодателю'}</FootNote>}
        <Btn block disabled={!valid} onClick={() => apply(job.id, message.trim(), phone.trim())}>
          Отправить отклик
        </Btn>
      </div>
    </SheetFrame>
  );
}

/* =====================================================================
   Размещение и редактирование
   ===================================================================== */

/** период оплаты по умолчанию для каждого типа занятости */
const DEFAULT_PERIOD: Record<JobType, SalaryPeriod> = { full: 'week', part: 'hour', gig: 'task' };
const TITLE_MAX = 48;
const DESC_MIN = 10;
const DESC_MAX = 600;

export function EditJobScreen({ jobId }: { jobId?: string }) {
  const { state, myCompany, publish, goTab, push, back } = useJobs();
  const existing = jobId ? state.jobs.find((j) => j.id === jobId) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [category, setCategory] = useState(existing?.category ?? CATEGORIES[0]);
  const [type, setType] = useState<JobType>(existing?.type ?? 'full');
  const [district, setDistrict] = useState(existing?.district ?? DISTRICTS[0]);
  const [from, setFrom] = useState(existing ? String(existing.salaryFrom) : '');
  const [to, setTo] = useState(existing?.salaryTo ? String(existing.salaryTo) : '');
  const [period, setPeriod] = useState<SalaryPeriod>(existing?.period ?? DEFAULT_PERIOD.full);
  // пока период не выбран вручную, он следует за типом занятости
  const [periodTouched, setPeriodTouched] = useState(!!existing);
  const [desc, setDesc] = useState(existing?.desc ?? '');
  const [reqs, setReqs] = useState(existing?.requirements.join('\n') ?? '');
  const [touched, setTouched] = useState({ title: false, from: false, desc: false });
  const touch = (k: keyof typeof touched) => () => setTouched((t) => ({ ...t, [k]: true }));

  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 7);
  const fromN = Number(from);
  const toN = Number(to);
  const rangeBad = to !== '' && fromN > 0 && toN < fromN;
  const reqList = reqs
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);

  const titleErr = title.trim().length < 3 ? 'Минимум 3 символа' : '';
  const fromErr = !(fromN > 0) ? 'Укажите хотя бы нижнюю границу' : '';
  const descLeft = Math.max(0, DESC_MIN - desc.trim().length);

  const draft: JobDraft = {
    title: title.trim(),
    category,
    type,
    district,
    salaryFrom: fromN,
    salaryTo: to ? toN : undefined,
    period,
    desc: desc.trim(),
    requirements: reqList,
    closed: existing?.closed,
  };

  const dirty =
    !existing ||
    JSON.stringify([draft.title, draft.category, draft.type, draft.district, draft.salaryFrom, draft.salaryTo ?? null, draft.period, draft.desc, draft.requirements]) !==
      JSON.stringify([existing.title, existing.category, existing.type, existing.district, existing.salaryFrom, existing.salaryTo ?? null, existing.period, existing.desc, existing.requirements]);

  const missing = [titleErr && 'должность', fromErr && 'оплату', descLeft > 0 && 'описание'].filter(Boolean) as string[];
  const valid = missing.length === 0 && !rangeBad;

  const submit = () => {
    const id = publish(draft, existing?.id);
    if (existing) back();
    else {
      goTab('mine');
      push({ name: 'myJob', jobId: id });
    }
  };

  const reason = !valid
    ? missing.length > 0
      ? `Чтобы ${existing ? 'сохранить' : 'опубликовать'}, заполните: ${missing.join(', ')}`
      : '«До» должно быть не меньше, чем «от»'
    : existing && !dirty
      ? 'Изменений пока нет'
      : '';

  return (
    <Screen tabbar={!existing}>
      {existing ? (
        <Header title="Редактирование" />
      ) : (
        <div className="jb-pagehead">
          <h1 className="jb-pagetitle">Новая вакансия</h1>
          <span className="jb-muted jb-small">Опубликуется сразу и появится в ленте у всех.</span>
        </div>
      )}

      <div className="jb-card jb-form">
        <div className="jb-from">
          <Logo company={myCompany} size={36} />
          <span className="jb-approw__text">
            <span className="jb-muted jb-small">От имени компании</span>
            <span className="jb-strong">{myCompany?.name}</span>
          </span>
          <button className="jb-link jb-small" onClick={() => push({ name: 'profile' })}>
            Изменить
          </button>
        </div>

        <Field
          label="Должность"
          htmlFor="jb-title"
          hint={<HintRow error={touched.title && !!titleErr} left={touched.title && titleErr ? titleErr : 'Коротко и понятно, без названия компании'} right={`${title.length}/${TITLE_MAX}`} />}
        >
          <input id="jb-title" className="jb-input" placeholder="Например, водитель эвакуатора" maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} onBlur={touch('title')} />
        </Field>

        <div className="jb-field">
          <span className="jb-field__label">Сфера</span>
          <div className="jb-chips jb-chips--wrap">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" className={`jb-filter ${category === c ? 'jb-filter--on' : ''}`} aria-pressed={category === c} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="jb-card jb-form">
        <h2 className="jb-section-title">Условия</h2>
        <div className="jb-field">
          <span className="jb-field__label">Занятость</span>
          <Segmented
            label="Занятость"
            value={type}
            onChange={(t) => {
              setType(t);
              if (!periodTouched) setPeriod(DEFAULT_PERIOD[t]);
            }}
            options={JOB_TYPES.map((t) => ({ id: t.id, label: t.label.replace(' занятость', '') }))}
          />
        </div>

        <div className="jb-field">
          <span className="jb-field__label">Оплата, {CURRENCY}</span>
          <Segmented
            label="Период оплаты"
            value={period}
            onChange={(p) => {
              setPeriod(p);
              setPeriodTouched(true);
            }}
            options={PERIODS.map((p) => ({ id: p.id, label: p.label }))}
          />
          <div className="jb-two">
            <input className="jb-input" inputMode="numeric" placeholder="от" aria-label="Оплата от" value={from} onChange={(e) => setFrom(digits(e.target.value))} onBlur={touch('from')} />
            <input className="jb-input" inputMode="numeric" placeholder="до — необязательно" aria-label="Оплата до" value={to} onChange={(e) => setTo(digits(e.target.value))} />
          </div>
          {rangeBad ? (
            <span className="jb-field__hint jb-field__hint--error">«До» должно быть не меньше, чем «от»</span>
          ) : fromN > 0 ? (
            <span className="jb-ux-preview">
              <span className="jb-muted">В ленте:</span>
              <span className="jb-chip jb-chip--salary">{salaryText({ salaryFrom: fromN, salaryTo: to ? toN : undefined, period })}</span>
            </span>
          ) : (
            <span className={`jb-field__hint ${touched.from ? 'jb-field__hint--error' : ''}`}>{fromErr}. Без «до» покажем точную сумму.</span>
          )}
        </div>

        <div className="jb-field">
          <span className="jb-field__label">Район</span>
          <div className="jb-chips jb-chips--wrap">
            {DISTRICTS.map((d) => (
              <button key={d} type="button" className={`jb-filter ${district === d ? 'jb-filter--on' : ''}`} aria-pressed={district === d} onClick={() => setDistrict(d)}>
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="jb-card jb-form">
        <h2 className="jb-section-title">Описание</h2>
        <Field
          label="Чем предстоит заниматься"
          htmlFor="jb-desc"
          hint={
            <HintRow
              error={touched.desc && descLeft > 0}
              left={descLeft > 0 ? `Ещё минимум ${descLeft} ${plural(descLeft, 'символ', 'символа', 'символов')}` : 'Задачи, график, условия'}
              right={`${desc.length}/${DESC_MAX}`}
            />
          }
        >
          <textarea id="jb-desc" className="jb-input jb-textarea" rows={4} maxLength={DESC_MAX} placeholder="Например: смены по 4 часа, работа в паре, инструмент выдаём." value={desc} onChange={(e) => setDesc(e.target.value)} onBlur={touch('desc')} />
        </Field>
        <Field
          label="Требования — необязательно"
          htmlFor="jb-reqs"
          hint={<HintRow left="Каждое требование — с новой строки" right={reqList.length > 0 ? `${reqList.length} шт.` : undefined} />}
        >
          <textarea id="jb-reqs" className="jb-input jb-textarea" rows={3} maxLength={400} placeholder={'Права категории B\nПунктуальность'} value={reqs} onChange={(e) => setReqs(e.target.value)} />
        </Field>
      </div>

      <Footer>
        <div className="jb-ux-footstack">
          {reason && <FootNote>{reason}</FootNote>}
          <Btn block disabled={!valid || !dirty} onClick={submit}>
            {existing ? 'Сохранить изменения' : 'Опубликовать'}
          </Btn>
        </div>
      </Footer>
    </Screen>
  );
}

/* =====================================================================
   Мои вакансии
   ===================================================================== */

export function MineScreen() {
  const { state, me, myCompany, push, goTab } = useJobs();
  const jobs = state.jobs.filter((j) => j.ownerNick === me.nick).sort(byFresh);
  const open = jobs.filter((j) => !j.closed);
  const closed = jobs.filter((j) => j.closed);

  const row = (j: Job) => {
    const apps = state.applications.filter((a) => a.jobId === j.id);
    const fresh = apps.filter((a) => a.status === 'sent').length;
    return (
      <button key={j.id} className="jb-approw" onClick={() => push({ name: 'myJob', jobId: j.id })}>
        <span className="jb-approw__text">
          <span className="jb-strong">{j.title}</span>
          <span className="jb-muted jb-small">
            {salaryText(j)} · {j.district}
          </span>
          <span className="jb-muted jb-small">Размещена {j.posted}</span>
        </span>
        <span className="jb-count">
          <b>{apps.length}</b>
          <span>{appsWord(apps.length)}</span>
          {fresh > 0 && <span className="jb-count__new">+{fresh} {plural(fresh, 'новый', 'новых', 'новых')}</span>}
        </span>
      </button>
    );
  };

  return (
    <Screen tabbar>
      <div className="jb-pagehead">
        <div className="jb-ux-headrow">
          <h1 className="jb-pagetitle">Мои вакансии</h1>
          {jobs.length > 0 && (
            <Btn size="sm" variant="secondary" onClick={() => goTab('create')}>
              {Icon.plus(16)}
              Разместить
            </Btn>
          )}
        </div>
      </div>

      <button className="jb-card jb-companyrow jb-companyrow--card" onClick={() => push({ name: 'company', companyId: me.companyId })}>
        <Logo company={myCompany} size={44} />
        <span className="jb-companyrow__text">
          <span className="jb-strong">{myCompany?.name}</span>
          <span className="jb-muted jb-small">
            {open.length} открыто · {jobs.length} всего · страница компании
          </span>
        </span>
      </button>

      {jobs.length === 0 ? (
        <section className="jb-card">
          <Empty
            icon={Icon.list(26)}
            title="Вы ещё не размещали вакансий"
            text="Опишите, кого ищете, — отклики будут приходить сюда."
            action={<Btn onClick={() => goTab('create')}>Разместить вакансию</Btn>}
          />
        </section>
      ) : (
        <>
          {open.length > 0 && (
            <section className="jb-card jb-list">
              <ListHead title={`Идёт набор · ${open.length}`} />
              {open.map(row)}
            </section>
          )}
          {closed.length > 0 && (
            <section className="jb-card jb-list">
              <ListHead title={`Набор закрыт · ${closed.length}`} sub="Не видны соискателям как открытые, отклики не принимаются" />
              {closed.map(row)}
            </section>
          )}
        </>
      )}
    </Screen>
  );
}

const DECISION_ORDER: Record<AppStatus, number> = { sent: 0, viewed: 0, invited: 1, rejected: 2 };

export function MyJobScreen({ jobId }: { jobId: string }) {
  const { state, push, setApplicantStatus, setClosed, openSheet, showToast } = useJobs();
  const job = state.jobs.find((j) => j.id === jobId);
  const apps = state.applications.filter((a) => a.jobId === jobId);

  // новые отклики считаются просмотренными, когда автор открыл вакансию
  const fresh = apps.filter((a) => a.status === 'sent').map((a) => a.id);
  const [seen] = useState(() => new Set(fresh));
  // порядок фиксируем при открытии, чтобы карточка не «прыгала» после решения
  const [order] = useState(() => [...apps].sort((a, b) => DECISION_ORDER[a.status] - DECISION_ORDER[b.status]).map((a) => a.id));
  useEffect(() => {
    fresh.forEach((id) => setApplicantStatus(id, 'viewed'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!job) return <MissingJob />;

  const sorted = [...apps].sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    return (ia < 0 ? -1 : ia) - (ib < 0 ? -1 : ib);
  });
  const pending = apps.filter((a) => a.status === 'sent' || a.status === 'viewed').length;
  const invited = apps.filter((a) => a.status === 'invited').length;

  const decide = (a: Application, status: AppStatus) => {
    setApplicantStatus(a.id, status);
    showToast(status === 'invited' ? `Приглашение отправлено. Позвоните: ${a.phone}` : status === 'rejected' ? 'Отказ отправлен' : 'Решение отменено');
  };

  return (
    <Screen>
      <Header title="Моя вакансия" />
      <div className="jb-stack">
        <section className="jb-card jb-section">
          <span className="jb-ux-callout-top">
            <span className={`jb-status ${job.closed ? 'jb-status--rejected' : 'jb-status--invited'}`}>{job.closed ? 'Набор закрыт' : 'Идёт набор'}</span>
            <span className="jb-muted jb-small">Размещена {job.posted}</span>
          </span>
          <h1 className="jb-title">{job.title}</h1>
          <span className="jb-muted jb-small">
            {salaryText(job)} · {typeLabel(job.type)} · {job.district}
          </span>
          <div className="jb-ux-actions">
            <Btn size="sm" variant="secondary" onClick={() => push({ name: 'edit', jobId: job.id })}>
              {Icon.edit(16)}
              Изменить
            </Btn>
            <Btn size="sm" variant="ghost" onClick={() => push({ name: 'job', jobId: job.id })}>
              Как видят другие
            </Btn>
          </div>
        </section>

        <section className="jb-card jb-list">
          <ListHead
            title={`${apps.length} ${appsWord(apps.length)}`}
            sub={
              apps.length === 0
                ? undefined
                : pending > 0
                  ? `${pending} ${plural(pending, 'ждёт', 'ждут', 'ждут')} решения${invited ? ` · ${invited} ${plural(invited, 'приглашён', 'приглашены', 'приглашены')}` : ''}`
                  : `Все рассмотрены${invited ? ` · ${invited} ${plural(invited, 'приглашён', 'приглашены', 'приглашены')}` : ''}`
            }
          />
          {apps.length === 0 ? (
            <Empty
              icon={Icon.users(26)}
              title="Откликов пока нет"
              text={job.closed ? 'Набор закрыт — новые отклики не придут. Откройте его снова, если ещё ищете людей.' : 'Как только кто-то откликнется, он появится здесь.'}
            />
          ) : (
            sorted.map((a) => {
              const decided = a.status === 'invited' || a.status === 'rejected';
              return (
                <div key={a.id} className={`jb-applicant ${a.status === 'rejected' ? 'jb-ux-applicant--rejected' : ''}`}>
                  <div className="jb-applicant__head">
                    <Avatar name={a.name} size={44} />
                    <span className="jb-approw__text">
                      <span className="jb-strong">
                        {a.name}
                        {seen.has(a.id) && <span className="jb-newdot">новый</span>}
                      </span>
                      <span className="jb-muted jb-small">{a.headline}</span>
                      <span className="jb-muted jb-small">Отклик {a.when}</span>
                    </span>
                    {decided && <StatusPill status={a.status} />}
                  </div>
                  <p className="jb-text jb-applicant__msg">{a.message}</p>
                  <span className="jb-applicant__phone">
                    {Icon.phone(16)}
                    {a.phone}
                  </span>
                  {!decided ? (
                    <div className="jb-two">
                      <Btn size="sm" variant="ghost" onClick={() => decide(a, 'rejected')}>
                        Отказать
                      </Btn>
                      <Btn size="sm" onClick={() => decide(a, 'invited')}>
                        Пригласить
                      </Btn>
                    </div>
                  ) : (
                    <span className="jb-ux-decided">
                      <span className="jb-muted jb-small">{a.status === 'invited' ? 'Свяжитесь с кандидатом по телефону' : 'Кандидат видит отказ'}</span>
                      <button className="jb-link jb-small" onClick={() => decide(a, 'viewed')}>
                        Отменить решение
                      </button>
                    </span>
                  )}
                </div>
              );
            })
          )}
        </section>

        <section className="jb-card jb-section">
          <h2 className="jb-section-title">Управление</h2>
          <p className="jb-muted jb-small">
            {job.closed
              ? 'Вакансия видна в ленте с пометкой «Набор закрыт». Откройте набор, чтобы снова принимать отклики.'
              : 'Нашли нужных людей? Закройте набор — вакансия останется в ленте, но новые отклики не придут.'}
          </p>
          <Btn block variant="secondary" onClick={() => setClosed(job.id, !job.closed)}>
            {job.closed ? 'Снова открыть набор' : 'Закрыть набор'}
          </Btn>
          <Btn block variant="danger" onClick={() => openSheet({ kind: 'closeJob', jobId: job.id })}>
            Удалить вакансию
          </Btn>
        </section>
      </div>
    </Screen>
  );
}

export function DeleteJobSheet({ jobId }: { jobId: string }) {
  const { state, deleteJob, setClosed, closeSheet } = useJobs();
  const job = state.jobs.find((j) => j.id === jobId);
  if (!job) return null;
  const n = state.applications.filter((a) => a.jobId === job.id).length;
  return (
    <SheetFrame label="Удаление вакансии" onClose={closeSheet}>
      <h2 className="jb-sheet__title">Удалить «{job.title}»?</h2>
      <p className="jb-text jb-muted">
        Вакансия пропадёт из ленты{n > 0 ? `, а ${n} ${appsWord(n)} на неё удалятся` : ''}. Вернуть не получится.
        {!job.closed && ' Если просто больше не ищете людей — закройте набор: его можно открыть снова.'}
      </p>
      <div className="jb-ux-footstack">
        <Btn block variant="danger" onClick={() => deleteJob(job.id)}>
          Удалить навсегда
        </Btn>
        {!job.closed && (
          <Btn block variant="secondary" onClick={() => setClosed(job.id, true)}>
            Закрыть набор вместо удаления
          </Btn>
        )}
        <Btn block variant="ghost" onClick={closeSheet}>
          Отмена
        </Btn>
      </div>
    </SheetFrame>
  );
}

/* =====================================================================
   Профиль
   ===================================================================== */

export function ProfileScreen() {
  const { me, myCompany, updateMe, updateMyCompany, back, showToast } = useJobs();
  const [name, setName] = useState(me.name);
  const [headline, setHeadline] = useState(me.headline);
  const [phone, setPhone] = useState(me.phone);
  const [companyName, setCompanyName] = useState(myCompany?.name ?? '');
  const [color, setColor] = useState(myCompany?.color ?? LOGO_COLORS[0]);

  const nameErr = name.trim().length < 2 ? 'Минимум 2 символа' : '';
  const companyErr = companyName.trim().length < 2 ? 'Минимум 2 символа' : '';
  const phoneErr = phone.trim() && phoneDigits(phone) < 4 ? 'Номер слишком короткий' : '';
  const valid = !nameErr && !companyErr && !phoneErr;
  const dirty =
    name.trim() !== me.name || headline.trim() !== me.headline || phone.trim() !== me.phone || companyName.trim() !== (myCompany?.name ?? '') || color !== (myCompany?.color ?? LOGO_COLORS[0]);

  const reason = !valid
    ? `Исправьте: ${[nameErr && 'имя', phoneErr && 'телефон', companyErr && 'название компании'].filter(Boolean).join(', ')}`
    : !dirty
      ? 'Изменений пока нет'
      : '';

  return (
    <Screen>
      <Header title="Профиль" />
      <div className="jb-stack">
        <section className="jb-card jb-profilehead">
          <Avatar name={name.trim() || me.name} size={72} />
          <span className="jb-title">{name.trim() || me.name}</span>
          <span className="jb-muted jb-small">{headline.trim() || 'Добавьте пару слов о себе'}</span>
        </section>

        <section className="jb-card jb-form">
          <h2 className="jb-section-title">Обо мне</h2>
          <Field label="Имя" htmlFor="jb-name" hint={nameErr ? <HintRow error left={nameErr} /> : undefined}>
            <input id="jb-name" className="jb-input" maxLength={32} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Кратко о себе" htmlFor="jb-head" hint={<HintRow left="Видно работодателям в каждом отклике" right={`${headline.length}/48`} />}>
            <input id="jb-head" className="jb-input" maxLength={48} placeholder="Например, механик · Веспуччи" value={headline} onChange={(e) => setHeadline(e.target.value)} />
          </Field>
          <Field label="Телефон" htmlFor="jb-ph" hint={<HintRow error={!!phoneErr} left={phoneErr || 'Подставляется в отклики автоматически'} />}>
            <input id="jb-ph" className="jb-input" inputMode="tel" placeholder="555-0100" value={phone} onChange={(e) => setPhone(cleanPhone(e.target.value))} />
          </Field>
        </section>

        <section className="jb-card jb-form">
          <h2 className="jb-section-title">Моя компания</h2>
          <div className="jb-from">
            <Logo company={{ name: companyName.trim() || '?', color }} size={44} />
            <span className="jb-muted jb-small">От её имени размещаются ваши вакансии.</span>
          </div>
          <Field label="Название" htmlFor="jb-co" hint={companyErr ? <HintRow error left={companyErr} /> : undefined}>
            <input id="jb-co" className="jb-input" maxLength={32} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          </Field>
          <div className="jb-field">
            <span className="jb-field__label">Цвет логотипа</span>
            <div className="jb-swatches">
              {LOGO_COLORS.map((c, i) => (
                <button key={c} type="button" className={`jb-swatch ${color === c ? 'jb-swatch--on' : ''}`} style={{ background: c }} aria-label={`Цвет ${i + 1}`} aria-pressed={color === c} onClick={() => setColor(c)}>
                  {color === c && Icon.check(16)}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      <Footer>
        <div className="jb-ux-footstack">
          {reason && <FootNote>{reason}</FootNote>}
          <Btn
            block
            disabled={!valid || !dirty}
            onClick={() => {
              updateMe({ name: name.trim(), headline: headline.trim(), phone: phone.trim() });
              updateMyCompany({ name: companyName.trim(), color });
              showToast('Профиль сохранён');
              back();
            }}
          >
            Сохранить
          </Btn>
        </div>
      </Footer>
    </Screen>
  );
}
