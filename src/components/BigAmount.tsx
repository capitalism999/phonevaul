import { useRef } from 'react';

const MAX_AMOUNT = 999_999_999_999;
/** Неразрывный пробел: в пропорциональном шрифте он вдвое уже, чем в моноширинном */
const THIN_SPACE = String.fromCharCode(0x00a0);

/** Размер шрифта по длине числа — чтобы сумма всегда помещалась в строку */
function sizeFor(text: string): number {
  const len = text.length || 1;
  if (len <= 6) return 64;
  if (len <= 9) return 56;
  if (len <= 12) return 44;
  return 36;
}

/** 10000000 → «10 000 000» с узкими пробелами */
function formatThin(value: number): string {
  const digits = Math.trunc(value).toString();
  const groups: string[] = [];
  for (let i = digits.length; i > 0; i -= 3) groups.unshift(digits.slice(Math.max(0, i - 3), i));
  return groups.join(THIN_SPACE);
}

interface BigAmountProps {
  value: number;
  /** Без onChange — только отображение (экран подтверждения) */
  onChange?: (value: number) => void;
  error?: boolean;
  autoFocus?: boolean;
}

/** Крупная сумма (как на референсе) */
export function BigAmount({ value, onChange, error, autoFocus }: BigAmountProps) {
  const ref = useRef<HTMLInputElement>(null);
  const text = value ? formatThin(value) : '';
  const style = { fontSize: sizeFor(text || '0') };

  return (
    <div className={`big-amount__value ${error ? 'big-amount__value--error' : ''}`} onClick={() => ref.current?.focus()}>
      {onChange ? (
        <input
          ref={ref}
          className="big-amount__input"
          style={style}
          inputMode="numeric"
          placeholder="0"
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
            onChange(Math.min(MAX_AMOUNT, Number(digits) || 0));
          }}
        />
      ) : (
        <span className="big-amount__input" style={style}>
          {text || '0'}
        </span>
      )}
      <span className="big-amount__cur">USDL</span>
    </div>
  );
}
