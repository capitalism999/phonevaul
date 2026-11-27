import type { ReactNode } from 'react';
import shallotLogo from '../assets/shallot/logo.svg';
import { AppIcon } from '../components/AppIcon';

export type AppId = 'vault' | 'shallot' | 'shallot99' | 'jobs';

interface SpringboardProps {
  onOpen: (appId: AppId, origin: DOMRect) => void;
  dimmed: boolean;
}

const APPS: { id: AppId; label: string; icon: ReactNode }[] = [
  { id: 'vault', label: 'The Vault', icon: <AppIcon size={60} /> },
  {
    id: 'shallot',
    label: 'Shallot',
    icon: (
      <span className="sb-icon__shallot">
        <img src={shallotLogo} width={44} height={44} alt="" />
      </span>
    ),
  },
  {
    id: 'shallot99',
    label: 'Shallot 99',
    icon: <span className="sb-icon__retro">{'>_'}</span>,
  },
  {
    id: 'jobs',
    label: 'Workline',
    icon: (
      <span className="sb-icon__jobs" aria-hidden>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="7" width="18" height="13" rx="2.5" />
          <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
          <path d="M3 12h18" />
        </svg>
      </span>
    ),
  },
];

/** Рабочий стол телефона в стиле iOS */
export function Springboard({ onOpen, dimmed }: SpringboardProps) {
  return (
    <div className={`springboard ${dimmed ? 'springboard--dimmed' : ''}`}>
      <div className="springboard__grid">
        {APPS.map((app) => (
          <button
            key={app.id}
            className="sb-app"
            onClick={(e) => {
              const icon = e.currentTarget.querySelector('.sb-icon') ?? e.currentTarget;
              onOpen(app.id, icon.getBoundingClientRect());
            }}
          >
            <div className="sb-icon">{app.icon}</div>
            <span className="sb-app__label">{app.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
