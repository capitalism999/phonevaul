import { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from '../components/StatusBar';
import { JobsApp } from '../jobs/JobsApp';
import { ShallotApp } from '../shallot/ShallotApp';
import { VaultApp } from '../VaultApp';
import { storage } from '../utils/storage';
import { Springboard, type AppId } from './Springboard';

type AppState = 'closed' | 'opening' | 'open' | 'closing';

const EASE_OPEN = 'cubic-bezier(0.2, 0.9, 0.25, 1)';
const EASE_CLOSE = 'cubic-bezier(0.4, 0, 0.2, 1)';

function useClock(): string {
  const fmt = () => new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }).replace(/^0/, '');
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const t = window.setInterval(() => setTime(fmt()), 10_000);
    return () => window.clearInterval(t);
  }, []);
  return time;
}

/**
 * Дев-оболочка «iPhone»: рабочий стол + запуск приложений с анимацией из иконки.
 * Приложения остаются в памяти после сворачивания и продолжают с того же экрана.
 * Используется только в браузере — в FiveM приложение встраивается в телефон сервера.
 */
export function Phone() {
  const screenRef = useRef<HTMLDivElement>(null);
  const layers = useRef<Partial<Record<AppId, HTMLDivElement | null>>>({});
  const origin = useRef({ x: 180, y: 364, scale: 0.17 });
  const [current, setCurrent] = useState<AppId | null>(null);
  const [state, setState] = useState<AppState>('closed');
  const [mounted, setMounted] = useState<AppId[]>([]);
  const time = useClock();

  const open = useCallback((id: AppId, rect: DOMRect) => {
    const screen = screenRef.current!.getBoundingClientRect();
    origin.current = {
      x: rect.left + rect.width / 2 - screen.left,
      y: rect.top + rect.height / 2 - screen.top,
      scale: rect.width / screen.width,
    };
    setMounted((m) => (m.includes(id) ? m : [...m, id]));
    setCurrent(id);
    setState('opening');
  }, []);

  const close = useCallback(() => {
    setState((s) => (s === 'open' || s === 'opening' ? 'closing' : s));
  }, []);

  // анимации открытия / закрытия текущего приложения
  useEffect(() => {
    const el = current ? layers.current[current] : null;
    if (!el || (state !== 'opening' && state !== 'closing')) return;
    const { x, y, scale } = origin.current;
    el.style.transformOrigin = `${x}px ${y}px`;
    const from = { transform: `scale(${scale})`, opacity: 0, borderRadius: '60px' };
    const to = { transform: 'scale(1)', opacity: 1, borderRadius: '24px' };
    const anim =
      state === 'opening'
        ? el.animate([from, { opacity: 1, offset: 0.35 }, to], { duration: 420, easing: EASE_OPEN })
        : el.animate([to, { opacity: 1, offset: 0.6 }, from], { duration: 320, easing: EASE_CLOSE });
    anim.onfinish = () => {
      if (state === 'opening') setState('open');
      else {
        setState('closed');
        setCurrent(null);
      }
    };
    return () => anim.cancel();
  }, [state, current]);

  const appVisible = state !== 'closed';

  return (
    <div className="dev-stage">
      <div className="device">
        <div className={`device__screen ${appVisible && current === 'jobs' ? 'device__screen--light' : ''}`} ref={screenRef}>
          <div className="wallpaper" />
          <Springboard onOpen={open} dimmed={appVisible} />

          {mounted.map((id) => {
            const visible = appVisible && current === id;
            return (
              <div
                key={id}
                ref={(el) => {
                  layers.current[id] = el;
                }}
                className={`phone-app ${visible ? '' : 'phone-app--hidden'}`}
              >
                {id === 'vault' ? (
                  <VaultApp showStatusBar={false} active={visible} onExit={close} />
                ) : id === 'jobs' ? (
                  <JobsApp showStatusBar={false} active={visible} onExit={close} />
                ) : (
                  <ShallotApp showStatusBar={false} active={visible} onExit={close} variant={id === 'shallot99' ? 'retro' : 'modern'} />
                )}
              </div>
            );
          })}

          <StatusBar time={time} />

          {appVisible && (
            <button className="home-indicator" onClick={close} aria-label="На рабочий стол">
              <span />
            </button>
          )}
        </div>
      </div>

      <div className="dev-panel">
        <span>Демо-оболочка · только в браузере</span>
        <button
          onClick={() => {
            storage.clear('vault:');
            storage.clear('shallot:');
            storage.clear('jobs:');
            window.location.reload();
          }}
        >
          Сбросить: первый запуск
        </button>
      </div>
    </div>
  );
}
