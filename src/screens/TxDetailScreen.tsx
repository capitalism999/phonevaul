import copyWhite from '../assets/icons/copy-white.svg';
import { TopBar } from '../components/TopBar';
import { STATUS_LABEL, TX_META, TxIcon } from '../components/TxRow';
import type { Transaction } from '../data/types';
import { fullDate } from '../utils/date';
import { formatSpaced, shortAddress } from '../utils/format';
import { useCopy } from '../utils/useCopy';

/** Подробности операции */
export function TxDetailScreen({ tx, onBack }: { tx: Transaction; onBack: () => void }) {
  const meta = TX_META[tx.type];
  const status = tx.status ?? 'done';

  return (
    <div className="screen subscreen">
      <div className="subscreen__head">
        <TopBar title="Операция" onBack={onBack} />
      </div>

      <div className="subscreen__scroll">
        <div className="tx-hero">
          <TxIcon type={tx.type} size={56} />
          <p className="tx-hero__title">{meta.title}</p>
          <p className={`tx-hero__amount tx__amount--${status === 'failed' ? 'failed' : tx.type}`}>
            {meta.sign}
            {formatSpaced(tx.amount)} <span className="tx-hero__cur">USDL</span>
          </p>
          <span className={`status-chip status-chip--${status}`}>{STATUS_LABEL[status]}</span>
        </div>

        <div className="detail-card">
          {tx.counterparty && meta.party && (
            <DetailRow label={meta.party} value={shortAddress(tx.counterparty)} copyValue={tx.counterparty} />
          )}
          {tx.note && <DetailRow label="Описание" value={tx.note} mono={false} />}
          <DetailRow label="Дата" value={fullDate(tx.timestamp)} mono={false} />
          <DetailRow label="Комиссия" value="0 USDL" />
        </div>

        {status === 'failed' && (
          <p className="t-body detail-note">
            Перевод не прошёл — деньги не списаны. Проверьте адрес и баланс и попробуйте снова.
          </p>
        )}
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  copyValue,
  mono = true,
}: {
  label: string;
  value: string;
  copyValue?: string;
  mono?: boolean;
}) {
  const [state, copy] = useCopy();
  return (
    <div className="detail-row">
      <span className="detail-row__label">{label}</span>
      <span className={`detail-row__value ${mono ? 't-mono-tight' : ''}`}>
        {value}
        {copyValue && (
          <button
            className={`copy-btn copy-btn--${state}`}
            onClick={() => copy(copyValue)}
            title={state === 'ok' ? 'Скопировано' : state === 'fail' ? 'Не удалось скопировать' : 'Скопировать'}
          >
            {state === 'ok' ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            ) : (
              <img src={copyWhite} width={14} height={14} alt="" />
            )}
          </button>
        )}
      </span>
    </div>
  );
}
