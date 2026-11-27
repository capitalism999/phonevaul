import copyWhite from '../assets/icons/copy-white.svg';
import arrowDown from '../assets/icons/arrow-down.svg';
import arrowUpRight from '../assets/icons/arrow-up-right.svg';
import plusBlack from '../assets/icons/plus-black.svg';
import { Glow } from '../components/Glow';
import { LimitBar } from '../components/LimitBar';
import { TxRow } from '../components/TxRow';
import type { Transaction, WalletState } from '../data/types';
import { formatBalance, shortAddress } from '../utils/format';
import { useCopy } from '../utils/useCopy';

/** Сколько операций показывать на главной */
const HISTORY_PREVIEW = 5;

interface HomeScreenProps {
  wallet: WalletState;
  onReceive: () => void;
  onSend: () => void;
  onBuy: () => void;
  onShowAllHistory: () => void;
  onOpenTx: (tx: Transaction) => void;
}

/** 2.1 Главная */
export function HomeScreen({ wallet, onReceive, onSend, onBuy, onShowAllHistory, onOpenTx }: HomeScreenProps) {
  const [copyState, copy] = useCopy();
  const balanceText = formatBalance(wallet.balance);
  // длинный баланс уменьшаем, чтобы «USDL» не уезжал за край
  const balanceSize = balanceText.length > 13 ? 'sm' : balanceText.length > 11 ? 'md' : 'lg';
  const history = wallet.history.slice(0, HISTORY_PREVIEW);

  return (
    <div className="screen">
      <Glow />
      <div className="home">
        {/* Адрес + аватар */}
        <div className="home__top">
          <button
            className={`address-pill ${copyState === 'ok' ? 'address-pill--copied' : copyState === 'fail' ? 'address-pill--failed' : ''}`}
            onClick={() => copy(wallet.address)}
            title={copyState === 'fail' ? 'Не удалось скопировать' : copyState === 'ok' ? 'Адрес скопирован' : 'Скопировать адрес'}
          >
            <span className="t-mono-tight">{shortAddress(wallet.address)}</span>
            {copyState === 'ok' ? <CheckIcon /> : <img src={copyWhite} width={16} height={16} alt="" />}
          </button>
        </div>

        {/* Баланс */}
        <div className="balance">
          <p className="balance__label">Баланс</p>
          <div className={`balance__row balance__row--${balanceSize}`}>
            <span className="balance__value">{balanceText}</span>
            <span className="balance__currency">USDL</span>
          </div>
        </div>

        {/* Действия */}
        <div className="actions">
          <button className="action" onClick={onReceive}>
            <img src={arrowDown} width={24} height={24} alt="" />
            <span className="t-label">Получить</span>
          </button>
          <button className="action" onClick={onSend}>
            <img src={arrowUpRight} width={24} height={24} alt="" />
            <span className="t-label">Перевести</span>
          </button>
          <button className="action action--accent" onClick={onBuy}>
            <img src={plusBlack} width={24} height={24} alt="" />
            <span className="t-label">Купить</span>
          </button>
        </div>

        {/* Лимиты */}
        <div className="card">
          <p className="t-card-title">Лимиты покупки</p>
          <LimitBar label="Общий лимит" limit={wallet.limits.global} />
          <LimitBar label="Личный лимит" limit={wallet.limits.personal} />
        </div>

        {/* История */}
        <div className="history">
          <div className="history__head">
            <p className="history__title">История</p>
            {wallet.history.length > HISTORY_PREVIEW && (
              <button className="history__all" onClick={onShowAllHistory}>
                Все
              </button>
            )}
          </div>
          {history.length > 0 ? (
            <div className="history__list">
              {history.map((tx) => (
                <TxRow key={tx.id} tx={tx} onOpen={onOpenTx} />
              ))}
            </div>
          ) : (
            <p className="t-body history__empty">Операций пока нет. Нажмите «Получить», чтобы показать свой адрес.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}
