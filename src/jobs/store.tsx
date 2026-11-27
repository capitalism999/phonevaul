import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { initialState, type AppStatus, type Company, type Job, type JobsState, type Me } from './data';

/* ================= Навигация ================= */

export type Tab = 'feed' | 'applications' | 'create' | 'mine';

export type Route =
  | { name: 'feed' }
  | { name: 'job'; jobId: string }
  | { name: 'company'; companyId: string }
  | { name: 'applications' }
  | { name: 'create' }
  | { name: 'edit'; jobId: string }
  | { name: 'mine' }
  | { name: 'myJob'; jobId: string }
  | { name: 'profile' };

const TAB_ROOT: Record<Tab, Route> = {
  feed: { name: 'feed' },
  applications: { name: 'applications' },
  create: { name: 'create' },
  mine: { name: 'mine' },
};

const TAB_OF: Partial<Record<Route['name'], Tab>> = {
  feed: 'feed',
  job: 'feed',
  company: 'feed',
  profile: 'feed',
  applications: 'applications',
  create: 'create',
  edit: 'mine',
  mine: 'mine',
  myJob: 'mine',
};

export type Sheet = { kind: 'apply'; jobId: string } | { kind: 'closeJob'; jobId: string } | null;

export interface Toast {
  id: number;
  text: string;
}

/* ================= Состояние ================= */

const STORAGE_KEY = 'jobs:state';

function loadState(): JobsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved?.version === initialState.version) return { ...initialState, ...saved, seenStatus: saved.seenStatus ?? {} };
    }
  } catch {
    /* ignore */
  }
  return initialState;
}

export type JobDraft = Omit<Job, 'id' | 'companyId' | 'posted' | 'postedAt' | 'applicantsCount' | 'ownerNick'>;

interface Store {
  state: JobsState;
  me: Me;
  myCompany?: Company;
  company: (id: string) => Company | undefined;
  route: Route;
  tab: Tab;
  canGoBack: boolean;
  sheet: Sheet;
  toast: Toast | null;
  push: (r: Route) => void;
  back: () => void;
  goTab: (t: Tab) => void;
  openSheet: (s: Sheet) => void;
  closeSheet: () => void;
  showToast: (text: string) => void;
  toggleSave: (jobId: string) => void;
  apply: (jobId: string, message: string, phone: string) => void;
  withdraw: (applicationId: string) => void;
  publish: (draft: JobDraft, jobId?: string) => string;
  setClosed: (jobId: string, closed: boolean) => void;
  deleteJob: (jobId: string) => void;
  setApplicantStatus: (applicationId: string, status: AppStatus) => void;
  updateMe: (patch: Partial<Me>) => void;
  updateMyCompany: (patch: Partial<Company>) => void;
  /** Отметить статусы моих откликов просмотренными (все или по id вакансии) — гасит бейдж «Отклики» */
  markApplicationsSeen: (jobId?: string) => void;
  /** Счётчики для таб-бара: непросмотренные приглашения/отказы и новые отклики на мои вакансии */
  badges: { applications: number; mine: number };
}

/** Статусы, о которых стоит сообщить кандидату бейджем */
const NOTIFY_STATUSES: AppStatus[] = ['invited', 'rejected'];

const Ctx = createContext<Store | null>(null);

export function JobsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<JobsState>(loadState);
  const [stack, setStack] = useState<Route[]>([{ name: 'feed' }]);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const route = stack[stack.length - 1];
  const me = state.me;
  const myCompany = state.companies.find((c) => c.id === me.companyId);

  const push = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const goTab = useCallback((t: Tab) => {
    setSheet(null);
    setStack([TAB_ROOT[t]]);
  }, []);
  const showToast = useCallback((text: string) => setToast({ id: Date.now(), text }), []);

  const toggleSave = useCallback((jobId: string) => {
    setState((s) => ({ ...s, saved: s.saved.includes(jobId) ? s.saved.filter((x) => x !== jobId) : [jobId, ...s.saved] }));
  }, []);

  const apply = useCallback(
    (jobId: string, message: string, phone: string) => {
      setState((s) => ({
        ...s,
        me: { ...s.me, phone },
        jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, applicantsCount: j.applicantsCount + 1 } : j)),
        applications: [
          { id: `a${Date.now()}`, jobId, nick: s.me.nick, name: s.me.name, headline: s.me.headline, message, phone, status: 'sent', when: 'только что' },
          ...s.applications,
        ],
      }));
      setSheet(null);
      showToast('Отклик отправлен');
    },
    [showToast],
  );

  const withdraw = useCallback(
    (applicationId: string) => {
      setState((s) => {
        const a = s.applications.find((x) => x.id === applicationId);
        return {
          ...s,
          jobs: s.jobs.map((j) => (a && j.id === a.jobId ? { ...j, applicantsCount: Math.max(0, j.applicantsCount - 1) } : j)),
          applications: s.applications.filter((x) => x.id !== applicationId),
        };
      });
      showToast('Отклик отозван');
    },
    [showToast],
  );

  const publish = useCallback(
    (draft: JobDraft, jobId?: string) => {
      const id = jobId ?? `j${Date.now()}`;
      setState((s) => {
        if (jobId) return { ...s, jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, ...draft } : j)) };
        const top = Math.max(0, ...s.jobs.map((j) => j.postedAt));
        const job: Job = { ...draft, id, companyId: s.me.companyId, ownerNick: s.me.nick, posted: 'только что', postedAt: top + 1, applicantsCount: 0 };
        return { ...s, jobs: [job, ...s.jobs] };
      });
      showToast(jobId ? 'Вакансия обновлена' : 'Вакансия опубликована');
      return id;
    },
    [showToast],
  );

  const setClosed = useCallback(
    (jobId: string, closed: boolean) => {
      setState((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, closed } : j)) }));
      setSheet(null);
      showToast(closed ? 'Набор закрыт' : 'Набор снова открыт');
    },
    [showToast],
  );

  const deleteJob = useCallback(
    (jobId: string) => {
      setState((s) => ({
        ...s,
        jobs: s.jobs.filter((j) => j.id !== jobId),
        applications: s.applications.filter((a) => a.jobId !== jobId),
        saved: s.saved.filter((x) => x !== jobId),
      }));
      setSheet(null);
      setStack([TAB_ROOT.mine]);
      showToast('Вакансия удалена');
    },
    [showToast],
  );

  const setApplicantStatus = useCallback((applicationId: string, status: AppStatus) => {
    setState((s) => ({ ...s, applications: s.applications.map((a) => (a.id === applicationId ? { ...a, status } : a)) }));
  }, []);

  const markApplicationsSeen = useCallback((jobId?: string) => {
    setState((s) => {
      let changed = false;
      const seenStatus = { ...s.seenStatus };
      for (const a of s.applications) {
        if (a.nick !== s.me.nick || (jobId && a.jobId !== jobId)) continue;
        if (seenStatus[a.id] !== a.status) {
          seenStatus[a.id] = a.status;
          changed = true;
        }
      }
      return changed ? { ...s, seenStatus } : s;
    });
  }, []);

  // Бейдж «Отклики» гаснет, когда пользователь увидел статус: открыл вкладку откликов
  // или карточку вакансии, на которую откликался.
  const routeJobId = route.name === 'job' ? route.jobId : undefined;
  useEffect(() => {
    if (route.name === 'applications') markApplicationsSeen();
    else if (routeJobId) markApplicationsSeen(routeJobId);
  }, [route.name, routeJobId, state.applications, markApplicationsSeen]);

  const badges = useMemo(() => {
    const myJobIds = new Set(state.jobs.filter((j) => j.ownerNick === me.nick).map((j) => j.id));
    let applications = 0;
    let mine = 0;
    for (const a of state.applications) {
      if (a.nick === me.nick) {
        if (NOTIFY_STATUSES.includes(a.status) && state.seenStatus[a.id] !== a.status) applications++;
      } else if (myJobIds.has(a.jobId) && a.status === 'sent') mine++;
    }
    return { applications, mine };
  }, [state.jobs, state.applications, state.seenStatus, me.nick]);

  const updateMe = useCallback((patch: Partial<Me>) => setState((s) => ({ ...s, me: { ...s.me, ...patch } })), []);
  const updateMyCompany = useCallback(
    (patch: Partial<Company>) =>
      setState((s) => ({ ...s, companies: s.companies.map((c) => (c.id === s.me.companyId ? { ...c, ...patch } : c)) })),
    [],
  );

  const store = useMemo<Store>(
    () => ({
      state,
      me,
      myCompany,
      company: (id) => state.companies.find((c) => c.id === id),
      route,
      tab: TAB_OF[route.name] ?? 'feed',
      canGoBack: stack.length > 1,
      sheet,
      toast,
      push,
      back,
      goTab,
      openSheet: setSheet,
      closeSheet: () => setSheet(null),
      showToast,
      toggleSave,
      apply,
      withdraw,
      publish,
      setClosed,
      deleteJob,
      setApplicantStatus,
      updateMe,
      updateMyCompany,
      markApplicationsSeen,
      badges,
    }),
    [state, me, myCompany, route, stack.length, sheet, toast, push, back, goTab, showToast, toggleSave, apply, withdraw, publish, setClosed, deleteJob, setApplicantStatus, updateMe, updateMyCompany, markApplicationsSeen, badges],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useJobs(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useJobs вне JobsProvider');
  return s;
}
