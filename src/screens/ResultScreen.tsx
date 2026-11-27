import { Button } from '../components/Button';
import type { Transaction } from '../data/types';
import { formatSpaced, shortAddress } from '../utils/format';

export interface OpOutcome {
  kind: 'send' | 'buy';
  ok: boolean;
  amount: number;
  to?: string;
  tx?: Transaction;
  error?: string;
}

interface ResultScreenProps {
  outcome: OpOutcome;
  onDone: () => void;
  onOpenTx: (tx: Transaction) => void;
  onRetry: () => void;
}

/** Итог перевода или покупки */
export function ResultScreen({ outcome, onDone, onOpenTx, onRetry }: ResultScreenProps) {
  const { kind, ok, amount, to, tx, error } = outcome;
  const title = ok
    ? kind === 'send'
      ? 'Перевод отправлен'
      : 'Покупка выполнена'
    : kind === 'send'
      ? 'Перевод не прошёл'
      : 'Покупка не прошла';

  return (
    <div className="screen subscreen result">
      <div className="result__body">
        <div className={`result__icon result__icon--${ok ? 'ok' : 'fail'}`}>
          {ok ? (
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          ) : (
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          )}
        </div>
        <h1 className="t-title">{title}</h1>
        <p className={`result__amount ${ok ? `tx__amount--${kind === 'send' ? 'sent' : 'purchase'}` : 'tx__amount--failed'}`}>
          {kind === 'send' ? '−' : '+'}
          {formatSpaced(amount)} <span className="tx-hero__cur">USDL</span>
        </p>
        <p className="t-body result__sub">
          {ok
            ? kind === 'send'
              ? `Получатель ${shortAddress(to ?? '')} увидит деньги сразу.`
              : 'USDL зачислены на ваш кошелёк.'
            : (error ?? 'Попробуйте ещё раз чуть позже.')}
        </p>
      </div>

      <div className="subscreen__footer">
        {ok && tx && (
          <Button variant="secondary" onClick={() => onOpenTx(tx)}>
            Подробнее
          </Button>
        )}
        {!ok && (
          <Button variant="secondary" onClick={onRetry}>
            Попробовать снова
          </Button>
        )}
        <Button onClick={onDone}>Готово</Button>
      </div>
    </div>
  );
}
