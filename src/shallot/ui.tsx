import type { ButtonHTMLAttributes, CSSProperties, ReactNode, RefObject } from 'react';
import { formatSpaced } from '../utils/format';
import { ACCENTS, type AccentId, type Product, type Shop } from './data';
import { productImage } from './productImages';
import { Ico, Star } from './icons';
import { useShallot, type Tab } from './store';

/* ---------- Форматирование ---------- */

export const usdl = (n: number) => `${formatSpaced(n)} USDL`;

/**
 * Крупная сумма моноширинным шрифтом: разряды разделены узким зазором (а не пробелом
 * шириной с цифру), «USDL» — на фиксированном отступе.
 */
export function MonoAmount({ value, className = '', curClassName = '' }: { value: number; className?: string; curClassName?: string }) {
  const groups = formatSpaced(value).split(' ');
  return (
    <span className={`sh-amount ${className}`}>
      <span className="sh-amount__num">
        {groups.map((g, i) => (
          <span key={i}>{g}</span>
        ))}
      </span>
      <span className={`sh-amount__cur ${curClassName}`}>USDL</span>
    </span>
  );
}

export function accentColor(id: AccentId): string {
  return ACCENTS.find((a) => a.id === id)?.color ?? ACCENTS[0].color;
}

/* ---------- Каркас экрана ---------- */

export function Screen({
  children,
  tabbar = false,
  className = '',
  accent,
}: {
  children: ReactNode;
  tabbar?: boolean;
  className?: string;
  /** цвет магазина: доступен внутри экрана как var(--sh-accent) */
  accent?: string;
}) {
  return (
    <div className={`sh-screen ${className}`} style={accent ? ({ '--sh-accent': accent } as CSSProperties) : undefined}>
      <div className="sh-screen__body">{children}</div>
      {tabbar && <TabBar />}
    </div>
  );
}

export function Header({ title, sub, right, onBack }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; onBack?: () => void }) {
  const { back } = useShallot();
  return (
    <div className="sh-header">
      <button className="sh-iconbtn" onClick={onBack ?? back} aria-label="Назад" title="Назад (Esc)">
        {Ico.back(20)}
      </button>
      <div className="sh-header__titles">
        <h1 className="sh-header__title">{title}</h1>
        {sub && <span className="sh-header__sub">{sub}</span>}
      </div>
      {right}
    </div>
  );
}

/** Нижний блок с основной кнопкой */
export function Footer({ children }: { children: ReactNode }) {
  return <div className="sh-footer">{children}</div>;
}

/* ---------- Таб-бар ---------- */

export function TabBar() {
  const { tab, goTab, state, myShop } = useShallot();
  // непрочитанные сообщения во всех чатах (как покупатель и как продавец)
  const chatUnread = state.orders.reduce(
    (n, o) =>
      n +
      (o.contact === 'chat' && o.buyer === state.activeNick ? o.unreadBuyer : 0) +
      (o.contact === 'chat' && myShop && o.shopId === myShop.id ? o.unreadSeller : 0),
    0,
  );
  // новые заказы с контактами (без чата) — на «Моём магазине»
  const sellerUnread = myShop ? state.orders.filter((o) => o.shopId === myShop.id && o.contact === 'contacts').reduce((n, o) => n + o.unreadSeller, 0) : 0;

  const items: { id: Tab; label: string; icon: ReactNode; badge?: number }[] = [
    { id: 'market', label: 'Маркет', icon: Ico.market(22) },
    { id: 'purchases', label: 'Покупки', icon: Ico.bag(22) },
    { id: 'chats', label: 'Чаты', icon: Ico.chat(22), badge: chatUnread },
    { id: 'seller', label: 'Магазин', icon: Ico.shop(22), badge: sellerUnread },
    { id: 'profiles', label: 'Профиль', icon: Ico.user(22) },
  ];

  return (
    <nav className="sh-tabbar" aria-label="Разделы">
      {items.map((it) => (
        <button
          key={it.id}
          className={`sh-tab ${tab === it.id ? 'sh-tab--active' : ''}`}
          aria-current={tab === it.id ? 'page' : undefined}
          onClick={() => goTab(it.id)}
        >
          <span className="sh-tab__icon">
            {it.icon}
            {!!it.badge && <span className="sh-tab__badge" aria-label={`${it.badge} новых`} />}
          </span>
          {it.label}
        </button>
      ))}
    </nav>
  );
}

/* ---------- Кнопки ---------- */

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'danger-soft' | 'ghost';
  size?: 'md' | 'sm';
}

export function Btn({ variant = 'primary', size = 'md', className = '', ...rest }: BtnProps) {
  return <button className={`sh-btn sh-btn--${variant} sh-btn--${size} ${className}`} {...rest} />;
}

/* ---------- Поля ---------- */

export function Field({
  label,
  hint,
  tone,
  htmlFor,
  children,
}: {
  label: string;
  hint?: ReactNode;
  tone?: 'ok' | 'error' | 'warn';
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="sh-field">
      <label className="sh-field__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && <span className={`sh-field__hint ${tone ? `sh-field__hint--${tone}` : ''}`}>{hint}</span>}
    </div>
  );
}

/* ---------- Карточка строк «название — значение» ---------- */

export function Rows({ rows, total }: { rows: [string, ReactNode][]; total?: [string, ReactNode] }) {
  return (
    <div className="sh-rows">
      {rows.map(([l, v]) => (
        <div key={l} className="sh-rows__row">
          <span className="sh-rows__label">{l}</span>
          <span className="sh-rows__value">{v}</span>
        </div>
      ))}
      {total && (
        <div className="sh-rows__row sh-rows__row--total">
          <span>{total[0]}</span>
          <span className="sh-rows__value">{total[1]}</span>
        </div>
      )}
    </div>
  );
}

/* ---------- Фото товара (или заглушка) ---------- */

/** Фото товаров — на прозрачном фоне (фон вырезан заранее) */
type ImageProduct = Pick<Product, 'image' | 'name'>;
const imgClass = (_p?: ImageProduct) => 'sh-prodimg';

export function ProductImage({ product, iconSize = 28 }: { product?: ImageProduct; iconSize?: number }) {
  const src = productImage(product?.image);
  return src ? <img className={imgClass(product)} src={src} alt={product?.name ?? ''} /> : <>{Ico.box(iconSize)}</>;
}

/** Квадратное превью товара: фото, если есть, иначе иконка */
export function ProductThumb({ product, size = 44 }: { product?: ImageProduct; size?: number }) {
  const src = productImage(product?.image);
  if (!src) return <Thumb size={size} />;
  return (
    <span className="sh-thumb sh-thumb--photo" style={{ width: size, height: size, borderRadius: Math.round(size / 4.8) }}>
      <img className={imgClass(product)} src={src} alt="" />
    </span>
  );
}

/* ---------- Аватарка магазина ---------- */

/** Аватарка магазина: загруженная картинка или первая буква названия в цвете акцента */
export function ShopAvatar({ shop, size = 48 }: { shop: Pick<Shop, 'name' | 'accent' | 'avatar'>; size?: number }) {
  const radius = Math.round(size / 4.8);
  if (shop.avatar) {
    return <img className="sh-shopavatar" src={shop.avatar} alt="" style={{ width: size, height: size, borderRadius: radius }} />;
  }
  return (
    <Thumb
      size={size}
      radius={radius}
      accent={accentColor(shop.accent)}
      icon={
        <span className="sh-thumb__letter" style={{ fontSize: Math.round(size * 0.375) }}>
          {shop.name[0]?.toUpperCase()}
        </span>
      }
    />
  );
}

/**
 * Читает картинку из файла и ужимает, чтобы она была лёгкой (хранится в состоянии магазина).
 * С width и height — обрезает по центру под эти пропорции; с maxSide — только уменьшает,
 * сохраняя пропорции и прозрачность.
 */
export function readImage(file: File, opts: { width: number; height: number } | { maxSide: number }): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      let sx = 0;
      let sy = 0;
      let sw = w;
      let sh = h;
      let dw: number;
      let dh: number;
      if ('maxSide' in opts) {
        const k = Math.min(1, opts.maxSide / Math.max(w, h));
        dw = Math.round(w * k);
        dh = Math.round(h * k);
      } else {
        const ratio = opts.width / opts.height;
        sw = Math.min(w, h * ratio);
        sh = sw / ratio;
        sx = (w - sw) / 2;
        sy = (h - sh) / 2;
        dw = opts.width;
        dh = opts.height;
      }
      const canvas = document.createElement('canvas');
      canvas.width = dw;
      canvas.height = dh;
      canvas.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/webp', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Не удалось прочитать картинку'));
    };
    img.src = url;
  });
}

/** Аватарка: квадрат 160×160 */
export const readAvatar = (file: File) => readImage(file, { width: 160, height: 160 });
/** Баннер витрины: 720×368 — под обложку высотой 184px в 2× */
export const readCover = (file: File) => readImage(file, { width: 720, height: 368 });
/** Фото товара: без обрезки, до 600px по большей стороне */
export const readProductPhoto = (file: File) => readImage(file, { maxSide: 600 });

/** Есть ли у магазина баннер (загруженный или оформленный с названием) */
export const hasCover = (shop: Pick<Shop, 'cover' | 'titleCover'>) => !!shop.cover || !!shop.titleCover;

/** Скрытый выбор картинки: открывается через ref.current.click() */
export function ImagePicker({
  inputRef,
  read,
  onPick,
  onError,
}: {
  inputRef: RefObject<HTMLInputElement>;
  read: (file: File) => Promise<string>;
  onPick: (url: string) => void;
  onError: (message: string) => void;
}) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/png,image/jpeg,image/webp,image/gif"
      hidden
      onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
          onPick(await read(file));
          onError('');
        } catch {
          onError('Не получилось открыть картинку — попробуйте PNG или JPG');
        }
      }}
    />
  );
}

/* ---------- Заглушки картинок ---------- */

export function Thumb({ size = 48, accent, icon, radius }: { size?: number; accent?: string; icon?: ReactNode; radius?: number }) {
  return (
    <span
      className="sh-thumb"
      style={{ width: size, height: size, borderRadius: radius ?? Math.round(size / 4.8), color: accent ?? 'var(--sh-muted)' }}
      aria-hidden
    >
      {icon ?? Ico.box(Math.round(size * 0.42))}
    </span>
  );
}

/**
 * Обложка магазина. У магазинов с titleCover — чёрный фон и название крупными моноширинными
 * буквами (серая заливка, красный контур); у остальных — простой тёмный фон.
 * topInset — высота под статус-баром, если обложка заходит под него.
 */
export function ShopCover({ shop, height, topInset = 0, children }: { shop: Shop; height: number; topInset?: number; children?: ReactNode }) {
  const title = shop.name.toUpperCase();
  // моноширинный символ ≈ 0.6em: подбираем размер, чтобы название влезло в ширину обложки
  const fontSize = Math.max(18, Math.min(44, Math.floor(300 / (title.length * 0.62))));
  // загруженный баннер важнее оформленного названия
  if (shop.cover) {
    return (
      <div className="sh-cover sh-cover--image" style={{ height, backgroundImage: `url(${shop.cover})` }}>
        {children}
      </div>
    );
  }
  return (
    <div className={shop.titleCover ? 'sh-cover sh-cover--title' : 'sh-cover'} style={{ height }}>
      {shop.titleCover && (
        <span className="sh-cover__title" style={{ top: topInset, fontSize }} aria-hidden>
          {title}
        </span>
      )}
      {children}
    </div>
  );
}

/* ---------- Рейтинг, статус, бейджи ---------- */

export function Rating({ shop, compact = false }: { shop: Shop; compact?: boolean }) {
  if (!shop.reviewsCount) return <span className="sh-muted sh-small">нет оценок</span>;
  return (
    <span className="sh-rating">
      <span className="sh-rating__star">
        <Star size={compact ? 13 : 14} />
      </span>
      {shop.rating.toFixed(1)}
      {!compact && <span className="sh-muted"> ({shop.reviewsCount})</span>}
    </span>
  );
}

export function ShopStatus({ shop, withSeen = true }: { shop: Shop; withSeen?: boolean }) {
  return (
    <span className="sh-status">
      <span className={`sh-status__dot ${shop.open ? '' : 'sh-status__dot--closed'}`} />
      <span className={shop.open ? 'sh-lime' : 'sh-red'}>{shop.open ? 'Открыт' : 'Закрыт'}</span>
      {withSeen && <span className="sh-muted">· {shop.seen}</span>}
    </span>
  );
}

export function Pill({ children, tone = 'lime' }: { children: ReactNode; tone?: 'lime' | 'muted' }) {
  return <span className={`sh-pill sh-pill--${tone}`}>{children}</span>;
}

export function Notice({ tone = 'amber', children }: { tone?: 'amber' | 'red'; children: ReactNode }) {
  return (
    <div className={`sh-notice sh-notice--${tone}`}>
      <span className="sh-notice__icon">{Ico.warn(18)}</span>
      <div className="sh-notice__text">{children}</div>
    </div>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="sh-section">
      <h2 className="sh-section__title">{children}</h2>
      {right}
    </div>
  );
}

/* ---------- Шторка ---------- */

export function SheetFrame({ children, label, onClose }: { children: ReactNode; label: string; onClose: () => void }) {
  return (
    <div className="sh-sheet-wrap">
      <button className="sh-sheet-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="sh-sheet" role="dialog" aria-label={label}>
        <span className="sh-sheet__grip" aria-hidden />
        {children}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`sh-toggle ${checked ? 'sh-toggle--on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="sh-toggle__knob" />
    </button>
  );
}
