import { useRef } from 'react';
import { formatSpaced } from '../utils/format';

const MAX_AMOUNT = 999_999_999_999;

interface AmountFieldProps {
  value: number;
  onChange: (value: number) => void;
  currency?: string;
  error?: boolean;
  autoFocus?: boolean;
}

/** Большое поле суммы: только цифры, разряды через пробел, валюта справа */
export function AmountField({ value, onChange, currency = 'USDL', error, autoFocus }: AmountFieldProps) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <label className={`amount-field ${error ? 'amount-field--error' : ''}`} onClick={() => ref.current?.focus()}>
      <input
        ref={ref}
        className="amount-field__input"
        inputMode="numeric"
        placeholder="0"
        autoFocus={autoFocus}
        value={value ? formatSpaced(value) : ''}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
          onChange(Math.min(MAX_AMOUNT, Number(digits) || 0));
        }}
      />
      <span className="amount-field__cur">{currency}</span>
    </label>
  );
}

/** Быстрые суммы: «100», «500», … и опционально «Макс» */
export function QuickAmounts({
  values,
  onPick,
  max,
}: {
  values: number[];
  onPick: (v: number) => void;
  max?: number;
}) {
  return (
    <div className="quick-amounts">
      {values.map((v) => (
        <button key={v} className="chip" onClick={() => onPick(v)}>
          {formatSpaced(v)}
        </button>
      ))}
      {max !== undefined && max > 0 && (
        <button className="chip chip--accent" onClick={() => onPick(max)}>
          Макс
        </button>
      )}
    </div>
  );
}
