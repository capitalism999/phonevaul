import { QuickAmounts } from '../components/AmountField';
import { BigAmount } from '../components/BigAmount';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import type { WalletState } from '../data/types';
import { isValidAddress } from '../utils/api';
import { formatBalance } from '../utils/format';

export interface SendDraft {
  to: string;
  amount: number;
}

interface SendScreenProps {
  wallet: WalletState;
  draft: SendDraft;
  onChange: (draft: SendDraft) => void;
  onBack: () => void;
  onNext: () => void;
}

/** Перевести: крупная сумма по центру, получатель и комиссия снизу */
export function SendScreen({ wallet, draft, onChange, onBack, onNext }: SendScreenProps) {
  const to = draft.to.trim();
  const own = to.toLowerCase() === wallet.address.toLowerCase();
  const addressOk = isValidAddress(to) && !own;
  // Ошибку показываем, только когда адрес точно неверный — не во время набора
  const typingPrefix = /^(0|0x[0-9a-fA-F]{0,39})$/.test(to);
  const addressError = to.length > 0 && !addressOk && !typingPrefix;
  const tooMuch = draft.amount > wallet.balance;
  const canContinue = addressOk && draft.amount > 0 && !tooMuch;

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) onChange({ ...draft, to: text.trim() });
    } catch {
      /* в CEF буфер может быть недоступен — игрок введёт адрес вручную */
    }
  };

  return (
    <div className="screen subscreen">
      <div className="subscreen__head">
        <TopBar title="Перевести" onBack={onBack} />
      </div>

      {/* Сумма */}
      <div className="big-amount">
        <BigAmount value={draft.amount} onChange={(amount) => onChange({ ...draft, amount })} error={tooMuch} autoFocus />
        <span className={`big-amount__hint ${tooMuch ? 'big-amount__hint--error' : ''}`}>
          {tooMuch ? 'Недостаточно средств · ' : 'Доступно '}
          {formatBalance(wallet.balance)} USDL
        </span>
        <QuickAmounts values={[100, 500, 1000]} max={wallet.balance} onPick={(amount) => onChange({ ...draft, amount })} />
      </div>

      {/* Получатель и комиссия */}
      <div className="send-rows">
        <label className={`send-row ${addressError ? 'send-row--error' : ''}`}>
          <span className="send-row__text">
            <span className="send-row__label">
              {addressError ? (own ? 'Это ваш адрес' : 'Неверный адрес') : 'Получатель'}
            </span>
            <input
              className="send-row__input t-mono-tight"
              placeholder="0x… адрес кошелька"
              spellCheck={false}
              value={draft.to}
              onChange={(e) => onChange({ ...draft, to: e.target.value.replace(/\s/g, '') })}
            />
          </span>
          {draft.to ? (
            <button className="input__action input__action--muted" onClick={() => onChange({ ...draft, to: '' })}>
              Очистить
            </button>
          ) : (
            <button className="input__action" onClick={paste}>
              Вставить
            </button>
          )}
        </label>

        <div className="send-row">
          <span className="send-row__text">
            <span className="send-row__label">Комиссия</span>
            <span className="send-row__value">
              0 USDL · <span className="send-row__free">Бесплатно</span>
            </span>
          </span>
        </div>
      </div>

      <div className="subscreen__footer">
        <Button onClick={onNext} disabled={!canContinue}>
          Продолжить
        </Button>
      </div>
    </div>
  );
}
