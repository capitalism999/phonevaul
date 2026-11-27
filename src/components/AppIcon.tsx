import iconGlow from '../assets/icons/icon-glow.svg';
import iconChest from '../assets/icons/icon-chest.svg';

/**
 * Иконка приложения для рабочего стола телефона (Figma: «Icon», 261×261).
 * size масштабирует иконку целиком, сохраняя пропорции макета.
 */
export function AppIcon({ size = 261 }: { size?: number }) {
  const scale = size / 261;
  return (
    <div className="app-icon" style={{ width: size, height: size }}>
      <div className="app-icon__inner" style={{ transform: `scale(${scale})` }}>
        <img className="app-icon__glow" src={iconGlow} width={818} height={582} alt="" />
        <img className="app-icon__chest" src={iconChest} width={184} height={184} alt="" />
      </div>
    </div>
  );
}
