import { useEffect, useRef, useState, type ReactNode } from 'react';
import warning from '../assets/icons/warning.svg';
import { Button } from '../components/Button';
import { Glow } from '../components/Glow';

interface Slide {
  title: string;
  text: string;
  art: ReactNode;
}

const SLIDES: Slide[] = [
  {
    title: 'Деньги между игроками',
    text: 'The Vault хранит USDL — валюту для расчётов напрямую между игроками.',
    art: (
      <div className="ob-art ob-art--wallet">
        <div className="ob-card ob-card--back" />
        <div className="ob-card">
          <span className="ob-card__label">Баланс</span>
          <span className="ob-card__value">
            10,000,000 <small>USDL</small>
          </span>
          <div className="ob-card__row">
            <span className="ob-card__chip" />
            <span className="ob-card__chip ob-card__chip--accent" />
            <span className="ob-card__chip" />
          </div>
        </div>
      </div>
    ),
  },
  {
    title: 'Переводы по адресу',
    text: 'У кошелька есть адрес вида 0x…. Покажите или продиктуйте его — и вам переведут USDL. Покупки ограничены общим и личным лимитом.',
    art: (
      <div className="ob-art ob-art--transfer">
        <div className="ob-pill t-mono-tight">0x7f3a....c91e</div>
        <div className="ob-flow">
          <span />
          <span />
          <span />
          <div className="ob-flow__coin">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15.3125 10.9375L9.6875 16.5625L4.0625 10.9375M9.6875 16.5625V3.4375" />
            </svg>
          </div>
        </div>
        <div className="ob-pill ob-pill--accent t-mono-tight">+500 USDL</div>
      </div>
    ),
  },
  {
    title: 'Сид-фраза — ваш ключ',
    text: '6 слов — единственный способ войти в кошелёк. Их можно сохранить запиской в инвентаре.',
    art: (
      <div className="ob-art ob-art--seed">
        <div className="ob-seed">
          {['orbit', '••••••', 'harbor', '••••••', '••••••', 'ember'].map((w, i) => (
            <div key={i} className="ob-seed__word t-mono">
              <span className="accent">{i + 1}</span> {w}
            </div>
          ))}
        </div>
        <div className="ob-badge">
          <img src={warning} width={16} height={16} alt="" />
          Храните в тайне
        </div>
      </div>
    ),
  },
];

/** Онбординг при первом запуске: что это за приложение */
export function OnboardingScreen({ onFinish, active = true }: { onFinish: () => void; active?: boolean }) {
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;
  const slide = SLIDES[index];

  const next = () => (last ? onFinish() : setIndex(index + 1));

  // ← / → — листать, Enter — «Далее»
  const keys = useRef({ next, index });
  keys.current = { next, index };
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      // preventDefault — иначе Enter ещё и «кликнет» по кнопке в фокусе и пролистает два слайда
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        keys.current.next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex(Math.max(0, keys.current.index - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  return (
    <div className="screen onboarding">
      <Glow />

      {/* «Пропустить» ведёт к последнему слайду — про сид-фразу важно прочитать */}
      {!last && (
        <button className="onboarding__skip" onClick={() => setIndex(SLIDES.length - 1)}>
          Пропустить
        </button>
      )}

      <div key={index} className="onboarding__slide">
        <div className="onboarding__art">{slide.art}</div>
        <div className="onboarding__text">
          <h1 className="t-title">{slide.title}</h1>
          <p className="t-body">{slide.text}</p>
        </div>
      </div>

      <div className="onboarding__footer">
        <div className="dots">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              className={`dots__dot ${i === index ? 'dots__dot--active' : ''}`}
              onClick={() => setIndex(i)}
              aria-label={`Слайд ${i + 1}`}
            />
          ))}
        </div>
        <Button onClick={next}>
          {last ? 'Создать кошелёк' : 'Далее'}
        </Button>
      </div>
    </div>
  );
}
