import { useState } from 'react';
import { BigAmount } from '../components/BigAmount';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import { formatBalance, formatSpaced, shortAddress } from '../utils/format';
import type { SendDraft } from './SendScreen';

interface SendConfirmScreenProps {
  draft: SendDraft;
  balance: number;
  onBack: () => void;
  onConfirm: () => Promise<void>;
}

/** Проверка перевода — та же раскладка, что у формы, но без редактирования */
export function SendConfirmScreen({ draft, balance, onBack, onConfirm }: SendConfirmScreenProps) {
  const [sending, setSending] = useState(false);

  const confirm = async () => {
    if (sending) return;
    setSending(true);
    await onConfirm();
  };

  return (
    <div className="screen subscreen">
      <div className="subscreen__head">
        <TopBar title="Проверьте перевод" onBack={sending ? () => {} : onBack} />
      </div>

      <div className="big-amount">
        <BigAmount value={draft.amount} />
        <span className="big-amount__hint big-amount__hint--warning">Переводы необратимы — сверьте адрес</span>
      </div>

      <div className="send-rows">
        <div className="send-row">
          <span className="send-row__text">
            <span className="send-row__label">Получатель</span>
            <span className="send-row__value t-mono-tight">{shortAddress(draft.to, 10, 8)}</span>
          </span>
        </div>
        <div className="send-row">
          <span className="send-row__text">
            <span className="send-row__label">Комиссия</span>
            <span className="send-row__value">
              0 USDL · <span className="send-row__free">Бесплатно</span>
            </span>
          </span>
        </div>
        <div className="send-row">
          <span className="send-row__text">
            <span className="send-row__label">Баланс после</span>
            <span className="send-row__value">{formatBalance(balance - draft.amount)} USDL</span>
          </span>
        </div>
      </div>

      <div className="subscreen__footer">
        <Button onClick={confirm} disabled={sending}>
          {sending ? 'Отправляем…' : `Отправить ${formatSpaced(draft.amount)} USDL`}
        </Button>
      </div>
    </div>
  );
}
