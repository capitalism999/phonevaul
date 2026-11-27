import copyBlack from '../assets/icons/copy-black.svg';
import { Button } from '../components/Button';
import { TopBar } from '../components/TopBar';
import { useCopy } from '../utils/useCopy';

/** 2.2 Получить */
export function ReceiveScreen({ address, onBack }: { address: string; onBack: () => void }) {
  const [copyState, copy] = useCopy();

  return (
    <div className="screen subscreen">
      <div className="subscreen__head">
        <TopBar title="Получить USDL" onBack={onBack} />
      </div>

      <div className="subscreen__scroll receive">
        <p className="t-body receive__hint">Покажите или продиктуйте этот адрес тому, кто переводит вам USDL.</p>

        <div className="card">
          <p className="t-card-title">Адрес кошелька</p>
          <p className="t-mono-tight address-full">
            <span className="accent">{address.slice(0, 6)}</span>
            {address.slice(6, -4)}
            <span className="accent">{address.slice(-4)}</span>
          </p>
          <Button
            className={copyState === 'ok' ? 'btn--done' : copyState === 'fail' ? 'btn--failed' : ''}
            icon={copyState === 'idle' ? <img src={copyBlack} width={16} height={16} alt="" /> : undefined}
            onClick={() => copy(address)}
          >
            {copyState === 'ok' ? 'Адрес скопирован' : copyState === 'fail' ? 'Не удалось скопировать' : 'Копировать'}
          </Button>
        </div>
      </div>
    </div>
  );
}
