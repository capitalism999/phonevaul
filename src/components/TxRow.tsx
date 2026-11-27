import historyReceived from '../assets/icons/history-received.svg';
import historySent from '../assets/icons/history-sent.svg';
import historyPurchase from '../assets/icons/history-purchase.svg';
import type { Transaction, TxStatus, TxType } from '../data/types';
import { formatTime, shortWhen } from '../utils/date';
import { formatSpaced, shortAddress } from '../utils/format';

export const TX_META: Record<TxType, { title: string; icon: string; sign: '+' | '-'; prefix?: string; party?: string }> = {
  received: { title: 'Получено', icon: historyReceived, sign: '+', prefix: 'от', party: 'Отправитель' },
  sent: { title: 'Отправлено', icon: historySent, sign: '-', prefix: 'на', party: 'Получатель' },
  purchase: { title: 'Покупка', icon: historyPurchase, sign: '+' },
};

export const STATUS_LABEL: Record<TxStatus, string> = {
  done: 'Выполнено',
  failed: 'Отклонено',
};

export function TxIcon({ type, size = 42 }: { type: TxType; size?: number }) {
  const icon = Math.round(size * 0.48);
  return (
    <div className={`tx__icon tx__icon--${type}`} style={{ width: size, height: size }}>
      <img src={TX_META[type].icon} width={icon} height={icon} alt="" />
    </div>
  );
}

/** Строка операции в истории; клик открывает подробности */
/** showTime — всегда показывать время (в истории дата уже в заголовке группы) */
export function TxRow({ tx, onOpen, showTime = false }: { tx: Transaction; onOpen: (tx: Transaction) => void; showTime?: boolean }) {
  const meta = TX_META[tx.type];
  const status = tx.status ?? 'done';
  const subtitle = tx.counterparty ? `${meta.prefix} ${shortAddress(tx.counterparty)}` : tx.note;

  return (
    <button className="tx tx--button" onClick={() => onOpen(tx)}>
      <div className="tx__main">
        <TxIcon type={tx.type} />
        <div className="tx__text">
          <p className="tx__title">{meta.title}</p>
          <p className="t-mono tx__sub">{subtitle}</p>
        </div>
      </div>
      <div className="tx__side">
        <p className={`tx__amount tx__amount--${status === 'failed' ? 'failed' : tx.type}`}>
          {meta.sign}
          {formatSpaced(tx.amount)} <span className="tx__cur">USDL</span>
        </p>
        <p className={`t-mono tx__sub tx__when tx__when--${status}`}>
          {status !== 'done' ? STATUS_LABEL[status].toLowerCase() : showTime ? formatTime(tx.timestamp) : shortWhen(tx.timestamp)}
        </p>
      </div>
    </button>
  );
}
