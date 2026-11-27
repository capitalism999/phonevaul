import cellular from '../assets/icons/cellular.svg';
import wifi from '../assets/icons/wifi.svg';
import battery from '../assets/icons/battery.svg';

/**
 * Системный статус-бар из макета. В игре его обычно рисует сам телефон —
 * тогда передайте showStatusBar={false} в <App />.
 */
export function StatusBar({ time = '9:41' }: { time?: string }) {
  return (
    <div className="status-bar">
      <div className="status-bar__time">{time}</div>
      <div className="status-bar__levels">
        <img src={cellular} width={19.2} height={12.226} alt="" />
        <img src={wifi} width={17.142} height={12.328} alt="" />
        <img src={battery} width={27.328} height={13} alt="" />
      </div>
    </div>
  );
}
