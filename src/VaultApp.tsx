import { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusBar } from './components/StatusBar';
import { mockWallet } from './data/mock';
import type { Transaction, WalletState } from './data/types';
import { BuyScreen } from './screens/BuyScreen';
import { HistoryScreen, type HistoryFilter } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ReceiveScreen } from './screens/ReceiveScreen';
import { ResultScreen, type OpOutcome } from './screens/ResultScreen';
import { SendConfirmScreen } from './screens/SendConfirmScreen';
import { SendScreen, type SendDraft } from './screens/SendScreen';
import { SeedLoginScreen } from './screens/SeedLoginScreen';
import { SeedPhraseScreen } from './screens/SeedPhraseScreen';
import { TxDetailScreen } from './screens/TxDetailScreen';
import { buyUsdl, sendUsdl } from './utils/api';
import { fetchNui, isEnvBrowser } from './utils/nui';
import { KEYS, storage } from './utils/storage';

export type Route =
  | 'onboarding'
  | 'seed'
  | 'login'
  | 'home'
  | 'receive'
  | 'history'
  | 'tx'
  | 'send'
  | 'sendConfirm'
  | 'buy'
  | 'result';

/** Стартовый экран: знакомство → сид-фраза → вход, в зависимости от прогресса */
function startRoute(): Route {
  if (storage.get(KEYS.onboarded) !== '1') return 'onboarding';
  if (storage.get(KEYS.hasWallet) !== '1') return 'seed';
  return 'login';
}

interface VaultAppProps {
  /** Показывать статус-бар из макета (выключите, если телефон рисует свой) */
  showStatusBar?: boolean;
  /** false — приложение свёрнуто (клавиши не обрабатываются) */
  active?: boolean;
  /** Выход из приложения (Esc на экранах без «назад») */
  onExit?: () => void;
  /** Данные кошелька; в браузере — моки */
  wallet?: WalletState;
  /** Есть ли у игрока записка с сид-фразой в инвентаре */
  hasNote?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function VaultApp({
  showStatusBar = true,
  active = true,
  onExit,
  wallet: walletProp = mockWallet,
  hasNote = true,
}: VaultAppProps) {
  const [route, setRoute] = useState<Route>(startRoute);
  // локальная копия кошелька: обновляется сразу после операции, пока сервер не пришлёт свежие данные
  const [wallet, setWallet] = useState<WalletState>(walletProp);
  useEffect(() => setWallet(walletProp), [walletProp]);
  const [sendDraft, setSendDraft] = useState<SendDraft>({ to: '', amount: 0 });
  const [outcome, setOutcome] = useState<OpOutcome | null>(null);
  const pool = useMemo(() => shuffle(wallet.seedPhrase), [wallet.seedPhrase]);
  // открытая транзакция и откуда в неё пришли (главная или история)
  const [openTx, setOpenTx] = useState<{ tx: Transaction; from: Route } | null>(null);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');

  const back: Partial<Record<Route, Route>> = {
    receive: 'home',
    history: 'home',
    tx: openTx?.from ?? 'home',
    send: 'home',
    sendConfirm: 'send',
    buy: 'home',
    result: 'home',
  };

  /** Применить успешную операцию к локальному кошельку */
  const applyTx = (tx: Transaction) =>
    setWallet((w) => {
      const delta = tx.type === 'sent' ? -tx.amount : tx.amount;
      const limits =
        tx.type === 'purchase'
          ? {
              global: { ...w.limits.global, used: w.limits.global.used + tx.amount },
              personal: { ...w.limits.personal, used: w.limits.personal.used + tx.amount },
            }
          : w.limits;
      return { ...w, balance: w.balance + delta, limits, history: [tx, ...w.history] };
    });

  const doSend = async () => {
    const res = await sendUsdl(sendDraft.to.trim(), sendDraft.amount);
    if (res.ok && res.tx) applyTx(res.tx);
    setOutcome({ kind: 'send', ok: res.ok, amount: sendDraft.amount, to: sendDraft.to.trim(), tx: res.tx, error: res.error });
    if (res.ok) setSendDraft({ to: '', amount: 0 });
    setRoute('result');
  };

  const openTransaction = (tx: Transaction, from: Route) => {
    setOpenTx({ tx, from });
    setRoute('tx');
  };

  const backTo = back[route];
  const goBack = useCallback(() => {
    if (backTo) setRoute(backTo);
    else onExit?.();
  }, [backTo, onExit]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goBack, active]);

  const screen = (() => {
    switch (route) {
      case 'onboarding':
        return (
          <OnboardingScreen
            active={active}
            onFinish={() => {
              storage.set(KEYS.onboarded, '1');
              setRoute(storage.get(KEYS.hasWallet) === '1' ? 'login' : 'seed');
            }}
          />
        );
      case 'seed':
        return (
          <SeedPhraseScreen
            words={wallet.seedPhrase}
            onSaveNote={async () => {
              // Lua должен ответить { ok: true }, если записка выдана в инвентарь
              const res = await fetchNui<{ ok: boolean }>('vault:saveSeedNote', { words: wallet.seedPhrase });
              return isEnvBrowser() ? true : Boolean(res?.ok);
            }}
            onContinue={() => {
              storage.set(KEYS.hasWallet, '1');
              setRoute('login');
            }}
          />
        );
      case 'login':
        return (
          <SeedLoginScreen
            address={wallet.address}
            pool={pool}
            active={active}
            // Кнопка «Использовать записку» — только если записка есть в инвентаре
            noteWords={hasNote ? wallet.seedPhrase : undefined}
            onSubmit={(phrase) => {
              // В игре проверка должна идти на сервере через fetchNui('vault:login', { phrase })
              const ok = phrase.join(' ') === wallet.seedPhrase.join(' ');
              if (ok) setRoute('home');
              return ok;
            }}
          />
        );
      case 'home':
        return (
          <HomeScreen
            wallet={wallet}
            onReceive={() => setRoute('receive')}
            onSend={() => setRoute('send')}
            onBuy={() => setRoute('buy')}
            onShowAllHistory={() => {
              setHistoryFilter('all');
              setRoute('history');
            }}
            onOpenTx={(tx) => openTransaction(tx, 'home')}
          />
        );
      case 'receive':
        return <ReceiveScreen address={wallet.address} onBack={() => setRoute('home')} />;
      case 'history':
        return (
          <HistoryScreen
            history={wallet.history}
            filter={historyFilter}
            onFilterChange={setHistoryFilter}
            onBack={() => setRoute('home')}
            onOpenTx={(tx) => openTransaction(tx, 'history')}
          />
        );
      case 'send':
        return (
          <SendScreen
            wallet={wallet}
            draft={sendDraft}
            onChange={setSendDraft}
            onBack={() => setRoute('home')}
            onNext={() => setRoute('sendConfirm')}
          />
        );
      case 'sendConfirm':
        return (
          <SendConfirmScreen draft={sendDraft} balance={wallet.balance} onBack={() => setRoute('send')} onConfirm={doSend} />
        );
      case 'buy':
        return (
          <BuyScreen
            wallet={wallet}
            onBack={() => setRoute('home')}
            onBuy={async (amount) => {
              const res = await buyUsdl(amount);
              if (res.ok && res.tx) {
                applyTx(res.tx);
                const price = Math.ceil(amount * (wallet.buyRate ?? 1));
                setWallet((w) => ({ ...w, bankBalance: (w.bankBalance ?? 0) - price }));
              }
              setOutcome({ kind: 'buy', ok: res.ok, amount, tx: res.tx, error: res.error });
              setRoute('result');
            }}
          />
        );
      case 'result':
        return outcome ? (
          <ResultScreen
            outcome={outcome}
            onDone={() => setRoute('home')}
            onOpenTx={(tx) => openTransaction(tx, 'home')}
            onRetry={() => setRoute(outcome.kind === 'send' ? 'sendConfirm' : 'buy')}
          />
        ) : null;
      case 'tx':
        return openTx ? <TxDetailScreen tx={openTx.tx} onBack={() => setRoute(openTx.from)} /> : null;
    }
  })();

  return (
    <div className="vault">
      {showStatusBar && <StatusBar />}
      {screen}
    </div>
  );
}
