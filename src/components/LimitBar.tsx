import type { Limit } from '../data/types';
import { formatSpaced } from '../utils/format';

/** Полоска лимита покупки: «Общий лимит 3 580 / 10 000» */
export function LimitBar({ label, limit }: { label: string; limit: Limit }) {
  const pct = limit.total > 0 ? Math.min(100, (limit.used / limit.total) * 100) : 0;
  const full = pct >= 100;
  return (
    <div className="limit">
      <div className="limit__row">
        <span className="limit__label">{label}</span>
        <span className={`t-mono ${full ? 'limit__value--full' : ''}`}>
          {full ? 'Исчерпан' : `${formatSpaced(limit.used)} / ${formatSpaced(limit.total)}`}
        </span>
      </div>
      <div className="limit__track">
        <div className={`limit__fill ${full ? 'limit__fill--full' : ''}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
