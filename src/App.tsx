import { useEffect, useState } from 'react';
import type { WalletState } from './data/types';
import { Phone } from './phone/Phone';
import { JobsApp } from './jobs/JobsApp';
import { ShallotApp } from './shallot/ShallotApp';
import { VaultApp } from './VaultApp';
import { fetchNui, isEnvBrowser } from './utils/nui';

/**
 * Сообщения от клиентского Lua (SendNUIMessage):
 *   { action: 'vault:open' }                     — приложение открыто, клавиши активны
 *   { action: 'vault:close' }                    — приложение свёрнуто
 *   { action: 'vault:setWallet', data: WalletState }
 *   { action: 'vault:setHasNote', data: boolean } — есть ли записка в инвентаре
 */
type NuiMessage =
  | { action: 'vault:open' | 'vault:close' }
  | { action: 'vault:setWallet'; data: WalletState }
  | { action: 'vault:setHasNote'; data: boolean };

function FiveMApp() {
  const [visible, setVisible] = useState(true);
  const [wallet, setWallet] = useState<WalletState | undefined>();
  const [hasNote, setHasNote] = useState(false);

  useEffect(() => {
    const onMessage = (e: MessageEvent<NuiMessage>) => {
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.action === 'vault:open') setVisible(true);
      else if (msg.action === 'vault:close') setVisible(false);
      else if (msg.action === 'vault:setWallet') setWallet(msg.data);
      else if (msg.action === 'vault:setHasNote') setHasNote(Boolean(msg.data));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Пока Lua не прислал кошелёк — ничего не рендерим (никаких тестовых данных в игре)
  if (!wallet) return null;

  return (
    <VaultApp
      key={wallet.address}
      showStatusBar={false}
      active={visible}
      wallet={wallet}
      hasNote={hasNote}
      onExit={() => {
        setVisible(false);
        fetchNui('vault:close');
      }}
    />
  );
}

/** Shallot в FiveM: { action: 'shallot:open' | 'shallot:close' } управляет горячими клавишами */
function FiveMShallot({ variant = 'modern' }: { variant?: 'modern' | 'retro' }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const onMessage = (e: MessageEvent<{ action?: string }>) => {
      if (e.data?.action === 'shallot:open') setVisible(true);
      else if (e.data?.action === 'shallot:close') setVisible(false);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return (
    <ShallotApp
      variant={variant}
      showStatusBar={false}
      active={visible}
      onExit={() => {
        setVisible(false);
        fetchNui('shallot:close');
      }}
    />
  );
}

/** Workline в FiveM: { action: 'jobs:open' | 'jobs:close' } управляет горячими клавишами */
function FiveMJobs() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const onMessage = (e: MessageEvent<{ action?: string }>) => {
      if (e.data?.action === 'jobs:open') setVisible(true);
      else if (e.data?.action === 'jobs:close') setVisible(false);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return (
    <JobsApp
      showStatusBar={false}
      active={visible}
      onExit={() => {
        setVisible(false);
        fetchNui('jobs:close');
      }}
    />
  );
}

/**
 * В браузере — дев-оболочка iPhone с рабочим столом.
 * В FiveM — только само приложение (телефон сервера рисует свою оболочку и статус-бар):
 * `index.html` — The Vault, `index.html?app=shallot` — Shallot, `index.html?app=shallot99` — Shallot 99, `index.html?app=jobs` — Workline.
 */
export function App() {
  if (isEnvBrowser()) return <Phone />;
  const app = new URLSearchParams(window.location.search).get('app');
  if (app === 'shallot') return <FiveMShallot />;
  if (app === 'shallot99') return <FiveMShallot variant="retro" />;
  if (app === 'jobs') return <FiveMJobs />;
  return <FiveMApp />;
}
