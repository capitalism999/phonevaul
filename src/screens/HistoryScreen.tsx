import { useMemo } from 'react';
import { TopBar } from '../components/TopBar';
import { TxRow } from '../components/TxRow';
import type { Transaction, TxType } from '../data/types';
import { dayLabel } from '../utils/date';

type Filter = 'all' | TxType;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'received', label: 'Получено' },
  { id: 'sent', label: 'Отправлено' },
  { id: 'purchase', label: 'Покупки' },
];

interface HistoryScreenProps {
  history: Transaction[];
  onBack: () => void;
  onOpenTx: (tx: Transaction) => void;
  /** Сохранённый фильтр — чтобы при возврате из транзакции он не сбрасывался */
  filter: Filter;
  onFilterChange: (f: Filter) => void;
}

export type { Filter as HistoryFilter };

/** Вся история операций: фильтры + группировка по дням */
export function HistoryScreen({ history, onBack, onOpenTx, filter, onFilterChange }: HistoryScreenProps) {
  const groups = useMemo(() => {
    const list = filter === 'all' ? history : history.filter((t) => t.type === filter);
    const map = new Map<string, Transaction[]>();
    for (const tx of [...list].sort((a, b) => b.timestamp - a.timestamp)) {
      const key = dayLabel(tx.timestamp);
      map.set(key, [...(map.get(key) ?? []), tx]);
    }
    return [...map.entries()];
  }, [history, filter]);

  return (
    <div className="screen subscreen">
      <div className="subscreen__head">
        <TopBar title="История" onBack={onBack} />
        <div className="filters">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              className={`filter ${filter === f.id ? 'filter--active' : ''}`}
              onClick={() => onFilterChange(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="subscreen__scroll">
        {groups.length === 0 ? (
          <p className="t-body history__empty history__empty--center">Таких операций пока нет</p>
        ) : (
          groups.map(([day, txs]) => (
            <section key={day} className="day-group">
              <h2 className="day-group__title">{day}</h2>
              <div className="history__list">
                {txs.map((tx) => (
                  <TxRow key={tx.id} tx={tx} onOpen={onOpenTx} showTime />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
