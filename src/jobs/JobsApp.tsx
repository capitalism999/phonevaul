import { useEffect } from 'react';
import { StatusBar } from '../components/StatusBar';
import {
  ApplicationsScreen,
  ApplySheet,
  CompanyScreen,
  DeleteJobSheet,
  EditJobScreen,
  FeedScreen,
  JobScreen,
  MineScreen,
  MyJobScreen,
  ProfileScreen,
} from './screens';
import { JobsProvider, useJobs, type Route } from './store';
import { ToastView } from './ui';

interface JobsAppProps {
  showStatusBar?: boolean;
  /** false — приложение свёрнуто, клавиши не обрабатываются */
  active?: boolean;
  /** Выход из приложения (Esc на корневом экране) */
  onExit?: () => void;
}

/** Workline — вакансии города: смотреть, откликаться и размещать свои */
export function JobsApp(props: JobsAppProps) {
  return (
    <JobsProvider>
      <JobsShell {...props} />
    </JobsProvider>
  );
}

function JobsShell({ showStatusBar = true, active = true, onExit }: JobsAppProps) {
  const { route, sheet, closeSheet, canGoBack, back, toast } = useJobs();

  // Esc: закрыть шторку → снять фокус с поля ввода (черновик формы не теряется) → назад → выйти
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.repeat) return;
      const el = document.activeElement as HTMLElement | null;
      if (sheet) closeSheet();
      else if (el && el.closest('.jb-app') && el.matches('input, textarea, select, [contenteditable="true"]')) el.blur();
      else if (canGoBack) back();
      else onExit?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, sheet, canGoBack, back, closeSheet, onExit]);

  return (
    <div className="vault jb-app">
      {showStatusBar && <StatusBar />}
      <div key={JSON.stringify(route)} className="jb-route">
        {renderRoute(route)}
      </div>
      {sheet?.kind === 'apply' && <ApplySheet jobId={sheet.jobId} />}
      {sheet?.kind === 'closeJob' && <DeleteJobSheet jobId={sheet.jobId} />}
      <ToastView toast={toast} />
    </div>
  );
}

function renderRoute(r: Route) {
  switch (r.name) {
    case 'feed':
      return <FeedScreen />;
    case 'job':
      return <JobScreen jobId={r.jobId} />;
    case 'company':
      return <CompanyScreen companyId={r.companyId} />;
    case 'applications':
      return <ApplicationsScreen />;
    case 'create':
      return <EditJobScreen />;
    case 'edit':
      return <EditJobScreen jobId={r.jobId} />;
    case 'mine':
      return <MineScreen />;
    case 'myJob':
      return <MyJobScreen jobId={r.jobId} />;
    case 'profile':
      return <ProfileScreen />;
  }
}
