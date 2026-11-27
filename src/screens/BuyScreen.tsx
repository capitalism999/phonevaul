import { useState } from 'react';
import { QuickAmounts } from '../components/AmountField';
import { BigAmount } from '../components/BigAmount';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import type { WalletState } from '../data/types';
import { formatSpaced } from '../utils/format';

interface BuyScreenProps {
  wallet: WalletState;
  onBack: () => void;
  onBuy: (amount: number) => Promise<void>;
}

/** Купить USDL с банковского счёта: крупная сумма по центру, счёт и лимит снизу */
export function BuyScreen({ wallet, onBack, onBuy }: BuyScreenProps) {
  const [amount, setAmount] = useState(0);
  const [buying, setBuying] = useState(false);

  const rate = wallet.buyRate ?? 1;
  const bank = wallet.bankBalance ?? 0;
  const { global, personal } = wallet.limits;
  // доступно к покупке — меньший из двух остатков лимита
  const limitLeft = Math.max(0, Math.min(global.total - global.used, personal.total - personal.used));
  const price = Math.ceil(amount * rate);
  const maxBuy = Math.min(limitLeft, Math.floor(bank / rate));

  const overLimit = amount > limitLeft;
  const noMoney = !overLimit && price > bank;
  const canBuy = amount > 0 && !overLimit && !noMoney && !buying;

  const hint =
    limitLeft === 0
      ? { text: 'Лимит покупки исчерпан — он обновится позже', tone: 'warning' }
      : overLimit
        ? { text: `Больше лимита · можно до ${formatSpaced(limitLeft)} USDL`, tone: 'error' }
        : noMoney
          ? { text: `Не хватает на счёте · $${formatSpaced(bank)}`, tone: 'error' }
          : { text: `Курс: 1 USDL = $${rate.toLocaleString('ru-RU')}`, tone: '' };

  const buy = async () => {
    if (!canBuy) return;
    setBuying(true);
    await onBuy(amount);
  };

  return (
    <div className="screen subscreen">
      <div className="subscreen__head">
        <TopBar title="Купить USDL" onBack={buying ? () => {} : onBack} />
      </div>

      {/* Сумма */}
      <div className="big-amount">
        <BigAmount value={amount} onChange={setAmount} error={overLimit || noMoney} autoFocus />
        <span className={`big-amount__hint ${hint.tone ? `big-amount__hint--${hint.tone}` : ''}`}>{hint.text}</span>
        <QuickAmounts values={[50, 100, 200]} max={maxBuy} onPick={setAmount} />
      </div>

      {/* Счёт, лимит, итог */}
      <div className="send-rows">
        <div className="send-row">
          <span className="send-row__text">
            <span className="send-row__label">Банковский счёт</span>
            <span className="send-row__value">${formatSpaced(bank)}</span>
          </span>
        </div>

        <div className="send-row">
          <span className="send-row__text">
            <span className="send-row__label">Доступно по лимиту</span>
            <span className={`send-row__value ${limitLeft === 0 ? 'send-row__value--warning' : ''}`}>
              {formatSpaced(limitLeft)} USDL
            </span>
          </span>
        </div>

        <div className="send-row">
          <span className="send-row__text">
            <span className="send-row__label">К оплате</span>
            <span className="send-row__value">
              ${formatSpaced(price)} · <span className="send-row__free">без комиссии</span>
            </span>
          </span>
        </div>
      </div>

      <div className="subscreen__footer">
        <Button onClick={buy} disabled={!canBuy}>
          {buying ? 'Покупаем…' : amount > 0 ? `Купить за $${formatSpaced(price)}` : 'Введите сумму'}
        </Button>
      </div>
    </div>
  );
}
