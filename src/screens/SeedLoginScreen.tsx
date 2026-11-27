import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../components/Button';
import { Glow } from '../components/Glow';
import iconChest from '../assets/icons/icon-chest.svg';
import { shortAddress } from '../utils/format';

interface SeedLoginScreenProps {
  address: string;
  /** Слова, из которых собирается фраза (в игре — перемешанные) */
  pool: string[];
  /** Проверка фразы. Вернуть true — вход выполнен. */
  onSubmit: (phrase: string[]) => boolean | Promise<boolean>;
  /**
   * Слова из записки в инвентаре. Если переданы — показывается кнопка
   * «Использовать записку», которая сама раскладывает слова и входит.
   */
  noteWords?: string[];
  /** false — приложение свёрнуто, горячие клавиши не обрабатываются */
  active?: boolean;
}

const NOTE_STEP_MS = 110;

interface DragState {
  poolIndex: number;
  /** Ячейка, из которой тащим слово (null — тащим из банка слов) */
  fromSlot: number | null;
  startX: number;
  startY: number;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  moved: boolean;
}

const DRAG_THRESHOLD = 4;

/** 1.3 Вход по сид-фразе (редизайн в стиле популярных кошельков) */
export function SeedLoginScreen({ address, pool, onSubmit, noteWords, active = true }: SeedLoginScreenProps) {
  const [slots, setSlots] = useState<(number | null)[]>(() => Array(pool.length).fill(null));
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [noteError, setNoteError] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;

  const used = new Set(slots.filter((s): s is number => s !== null));
  const complete = slots.every((s) => s !== null);

  const placeWord = useCallback((poolIndex: number, slotIndex?: number) => {
    setError(false);
    setNoteError(false);
    setSlots((prev) => {
      const target = slotIndex ?? prev.findIndex((s) => s === null);
      if (target < 0) return prev;
      // слово может стоять только в одной ячейке
      const next = prev.map((s) => (s === poolIndex ? null : s));
      next[target] = poolIndex;
      return next;
    });
  }, []);

  const clearSlot = useCallback((slotIndex: number) => {
    setError(false);
    setSlots((prev) => prev.map((s, i) => (i === slotIndex ? null : s)));
  }, []);

  /** Меняет местами содержимое двух ячеек (в т.ч. перенос в пустую) */
  const swapSlots = useCallback((from: number, to: number) => {
    if (from === to) return;
    setError(false);
    setSlots((prev) => {
      const next = [...prev];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }, []);

  const handlePointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    poolIndex: number,
    fromSlot: number | null = null,
  ) => {
    if (autofilling || e.button !== 0) return;
    if (fromSlot === null && used.has(poolIndex)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setDrag({
      poolIndex,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      moved: false,
      fromSlot,
    });
  };

  useEffect(() => {
    if (!drag) return;

    const slotAt = (x: number, y: number): number | null => {
      const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-slot]');
      return el ? Number(el.dataset.slot) : null;
    };

    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const moved = d.moved || Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > DRAG_THRESHOLD;
      setDrag({ ...d, x: e.clientX, y: e.clientY, moved });
      setHoverSlot(moved ? slotAt(e.clientX, e.clientY) : null);
    };

    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (d) {
        const target = d.moved ? slotAt(e.clientX, e.clientY) : null;
        if (d.fromSlot !== null) {
          // слово из ячейки: клик — убрать, перетаскивание — переставить или вынести
          if (!d.moved) clearSlot(d.fromSlot);
          else if (target !== null) swapSlots(d.fromSlot, target);
          else clearSlot(d.fromSlot);
        } else if (!d.moved) {
          placeWord(d.poolIndex); // простой клик — в первую свободную ячейку
        } else if (target !== null) {
          placeWord(d.poolIndex, target);
        }
      }
      setDrag(null);
      setHoverSlot(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    // подписываемся один раз на начало перетаскивания
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null, placeWord, clearSlot, swapSlots]);

  /** Раскладывает слова из записки по ячейкам по одному, затем входит */
  const applyNote = () => {
    if (!noteWords || autofilling) return;

    const taken = new Set<number>();
    const order = noteWords.map((word) => {
      const idx = pool.findIndex((w, i) => w === word && !taken.has(i));
      taken.add(idx);
      return idx;
    });
    // слова записки не из этого кошелька — не раскладываем
    if (order.length !== pool.length || order.includes(-1)) {
      setError(false);
      setNoteError(true);
      return;
    }

    setAutofilling(true);
    setError(false);
    setNoteError(false);
    setSlots(Array(pool.length).fill(null));

    order.forEach((poolIndex, slotIndex) => {
      timers.current.push(
        window.setTimeout(() => placeWord(poolIndex, slotIndex), NOTE_STEP_MS * (slotIndex + 1)),
      );
    });
    timers.current.push(
      window.setTimeout(async () => {
        await submit(order.map((i) => pool[i]));
        setAutofilling(false);
      }, NOTE_STEP_MS * (order.length + 1) + 250),
    );
  };

  const handleSubmit = () => {
    if (!complete) return;
    void submit(slots.map((s) => pool[s as number]));
  };

  const submit = async (phrase: string[]) => {
    const ok = await onSubmit(phrase);
    // слова не стираем: ошибка держится до следующего действия пользователя
    if (!ok) setError(true);
  };

  /** Клик по уже использованному слову в банке — вернуть его из ячейки */
  const returnWord = (poolIndex: number) => {
    const slotIndex = slots.indexOf(poolIndex);
    if (slotIndex >= 0 && !autofilling) clearSlot(slotIndex);
  };

  // Горячие клавиши: Enter — войти, Backspace — убрать последнее слово
  const keyState = useRef({ complete, autofilling, slots, handleSubmit: () => {} });
  keyState.current = { complete, autofilling, slots, handleSubmit: () => handleSubmit() };
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const k = keyState.current;
      if (k.autofilling) return;
      if (e.key === 'Enter' && k.complete) {
        e.preventDefault();
        k.handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        let last = -1;
        k.slots.forEach((s, i) => {
          if (s !== null) last = i;
        });
        if (last >= 0) clearSlot(last);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, clearSlot]);


  const clearAll = () => {
    if (autofilling) return;
    setError(false);
    setNoteError(false);
    setSlots(Array(pool.length).fill(null));
  };

  const filled = slots.filter((s) => s !== null).length;
  const nextSlot = slots.findIndex((s) => s === null);

  return (
    <div className={`screen login ${error ? 'login--error' : ''}`}>
      <Glow />

      {/* Шапка: иконка, заголовок, адрес */}
      <div className="login__head">
        <div className="login__logo">
          <img src={iconChest} width={32} height={32} alt="" />
        </div>
        <h1 className="t-title login__title">Вход в кошелёк</h1>
        <div className="login__address t-mono-tight">{shortAddress(address)}</div>
      </div>

      {/* Карточка сид-фразы */}
      <div className="phrase-card">
        <div className="phrase-card__head">
          <div className="phrase-card__titles">
            <span className="t-card-title">Сид-фраза</span>
            <span className={`phrase-card__hint ${noteError ? 'phrase-card__hint--error' : ''}`}>
              {error
                ? 'Неверный порядок слов'
                : noteError
                  ? 'Записка от другого кошелька'
                  : 'Нажмите или перетащите слова'}
            </span>
          </div>
          {filled > 0 && !autofilling ? (
            <button className="phrase-card__clear" onClick={clearAll}>
              Очистить
            </button>
          ) : (
            <span className="phrase-card__count t-mono">
              {filled}/{slots.length}
            </span>
          )}
        </div>

        <div className="phrase-progress">
          {slots.map((s, i) => (
            <span key={i} className={`phrase-progress__seg ${s !== null ? 'is-on' : ''}`} />
          ))}
        </div>

        <div className="phrase-grid">
          {slots.map((poolIndex, i) => {
            const isTarget = drag?.moved && hoverSlot === i && drag.fromSlot !== i;
            const isSource = drag?.moved && drag.fromSlot === i;
            const state = isTarget
              ? 'target'
              : isSource
                ? 'empty'
                : poolIndex !== null
                ? 'filled'
                : i === nextSlot && !drag?.moved && !autofilling
                  ? 'next'
                  : 'empty';
            return (
              <button
                key={i}
                data-slot={i}
                className={`phrase-slot phrase-slot--${state}`}
                onPointerDown={(e) => poolIndex !== null && handlePointerDown(e, poolIndex, i)}
                title={poolIndex !== null ? 'Перетащите, чтобы переставить, или нажмите, чтобы убрать' : undefined}
              >
                <span className="phrase-slot__num">{i + 1}</span>
                {state === 'filled' && <span className="phrase-slot__word">{pool[poolIndex as number]}</span>}
                {state === 'target' && <span className="phrase-slot__drop">сюда</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Банк слов */}
      <div className="word-bank">
        {pool.map((word, i) => {
          const taken = used.has(i) || (drag?.moved && drag.poolIndex === i);
          return (
            <button
              key={i}
              className={`bank-word ${taken ? 'bank-word--used' : ''}`}
              // возврат — на pointerdown: click после постановки слова иначе сразу вернул бы его обратно
              onPointerDown={(e) => (used.has(i) ? e.button === 0 && returnWord(i) : handlePointerDown(e, i))}
              disabled={autofilling}
              title={used.has(i) ? 'Вернуть слово' : undefined}
            >
              {word}
            </button>
          );
        })}
      </div>

      <div className="login__footer">
        {noteWords && (
          <Button variant="secondary" onClick={applyNote} disabled={autofilling} icon={<NoteIcon />}>
            {autofilling ? 'Читаем записку…' : 'Использовать записку'}
          </Button>
        )}
        <Button onClick={handleSubmit} disabled={!complete || autofilling}>
          Войти
        </Button>
      </div>

      {drag?.moved &&
        createPortal(
          <div className="bank-word bank-word--ghost" style={{ left: drag.x - drag.offsetX, top: drag.y - drag.offsetY }}>
            {pool[drag.poolIndex]}
          </div>,
          document.body,
        )}
    </div>
  );
}

function NoteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M8 13h8M8 17h5" />
    </svg>
  );
}
