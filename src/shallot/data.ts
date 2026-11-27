import avatarRobson from '../assets/shallot/avatars/robson.webp';
import avatarSeftky from '../assets/shallot/avatars/seftky.webp';
/* ================= Shallot: модель данных и тестовые данные из макета ================= */

export const STATE_VERSION = 8;

export const PRICES = {
  /** Вход и первый профиль */
  entry: 1500,
  /** Дополнительный профиль */
  profile: 1500,
  /** Открытие магазина */
  shop: 10000,
} as const;

/** Варианты продвижения (в макете — [срок]/[цена], значения — допущение) */
export const PROMO_OPTIONS = [
  { id: 'd1', label: '1 день', days: 1, price: 500 },
  { id: 'd3', label: '3 дня', days: 3, price: 1200 },
  { id: 'd7', label: '7 дней', days: 7, price: 2500 },
] as const;

export const ACCENTS = [
  { id: 'lime', label: 'лаймовый', color: '#C6F24E' },
  { id: 'amber', label: 'янтарный', color: '#F2B04A' },
  { id: 'sky', label: 'голубой', color: '#5EC8F2' },
  { id: 'pink', label: 'розовый', color: '#F27AB6' },
] as const;

export type AccentId = (typeof ACCENTS)[number]['id'];

export interface Profile {
  nick: string;
  bio: string;
  /** id магазина, если у профиля он есть */
  shopId?: string;
}

export interface Shop {
  id: string;
  name: string;
  desc: string;
  ownerNick: string;
  open: boolean;
  /** «в сети сегодня» / «в сети на этой неделе» / «новый магазин» */
  seen: string;
  rating: number;
  reviewsCount: number;
  /** Распределение оценок 5..1 в процентах — для экрана отзывов */
  distribution: [number, number, number, number, number];
  promotedUntil?: number;
  accent: AccentId;
  layout: 'grid' | 'list';
  /** Оформленная обложка: чёрный фон и название крупными буквами с красным контуром. Есть только у «Тихой гавани» */
  titleCover?: boolean;
  /** Аватарка магазина: URL картинки (загруженная — data URL 160×160). Нет — первая буква названия */
  avatar?: string;
  /** Баннер вверху витрины: URL картинки (загруженный — data URL 720×368). Важнее titleCover */
  cover?: string;
  categories: string[];
  wallet: string;
}

export interface Product {
  id: string;
  shopId: string;
  category: string;
  name: string;
  desc: string;
  price: number;
  qty: number;
  /** Имя файла фото в src/assets/shallot/products/ (без расширения) */
  image?: string;
}

export interface Review {
  id: string;
  shopId: string;
  author: string;
  stars: number;
  text: string;
  when: string;
}

export interface ChatMessage {
  id: string;
  /** Ник автора; 'system' — служебное сообщение */
  from: string;
  text: string;
  time: string;
}

export interface Order {
  id: number;
  shopId: string;
  productName: string;
  qty: number;
  total: number;
  buyer: string;
  when: string;
  paidAt: string;
  contact: 'chat' | 'contacts';
  contactText?: string;
  messages: ChatMessage[];
  /** Непрочитанные: у покупателя и у продавца */
  unreadBuyer: number;
  unreadSeller: number;
  /** Оценка, если покупатель уже оставил отзыв */
  reviewStars?: number;
}

export interface ShallotState {
  /** Версия формата — при смене старое сохранённое состояние сбрасывается */
  version: number;
  registered: boolean;
  wallet: { address: string; balance: number };
  profiles: Profile[];
  activeNick: string;
  shops: Shop[];
  products: Product[];
  reviews: Review[];
  orders: Order[];
  nextOrderId: number;
}

const HARBOR_WALLET = '0x7f3a9b2e41d8c06f5a1e3b9d72c4e8a0f6d5c91e';

export const initialState: ShallotState = {
  version: STATE_VERSION,
  registered: false,
  wallet: { address: HARBOR_WALLET, balance: 14_200 },
  profiles: [
    { nick: 'ghost_runner', bio: 'Покупаю оптом, на связи по вечерам.' },
    { nick: 'harbor_master', bio: 'Продаю через тайники.', shopId: 'harbor' },
  ],
  activeNick: 'ghost_runner',
  shops: [
    {
      id: 'harbor',
      name: 'Тихая гавань',
      desc: 'Работаем с 2024. Передача через тайник в течение часа после оплаты. Пишите в чат заказа.',
      ownerNick: 'harbor_master',
      open: true,
      seen: 'в сети сегодня',
      rating: 4.8,
      reviewsCount: 126,
      distribution: [82, 12, 3, 1, 2],
      promotedUntil: Date.now() + 3 * 86_400_000,
      accent: 'lime',
      layout: 'grid',
      titleCover: true,
      categories: ['Оружие', 'Патроны', 'Броня', 'Ножи', 'Инструменты', 'Взлом', 'Электроника', 'Документы', 'Транспорт', 'Медицина', 'Связь', 'Услуги'],
      wallet: HARBOR_WALLET,
    },
    {
      id: 'rust',
      name: 'Ржавый ключ',
      desc: 'Инструмент для тех, кто знает, зачем он нужен.',
      ownerNick: 'rusty',
      open: true,
      seen: 'в сети сегодня',
      rating: 4.6,
      reviewsCount: 54,
      distribution: [74, 16, 6, 2, 2],
      accent: 'amber',
      layout: 'grid',
      avatar: avatarRobson,
      categories: ['Инструменты'],
      wallet: '0x2b81c4f09ad3e7651b0c9f2e84a7d3c6015be4a7',
    },
    {
      id: 'owl',
      name: 'Night Owl Supply',
      desc: 'Документы и инструмент. Работаем по ночам.',
      ownerNick: 'night_owl',
      open: false,
      seen: 'в сети на этой неделе',
      rating: 4.1,
      reviewsCount: 38,
      distribution: [58, 18, 10, 6, 8],
      accent: 'sky',
      layout: 'grid',
      categories: ['Инструменты', 'Документы'],
      wallet: '0xd94e0a7c3b2f18e65d0c4a9b7f31e2c8a56d0b13',
    },
    {
      id: 'ghost',
      name: 'Призрак',
      desc: 'Услуги водителя и сопровождения.',
      ownerNick: 'phantom',
      open: true,
      seen: 'новый магазин',
      rating: 0,
      reviewsCount: 0,
      distribution: [0, 0, 0, 0, 0],
      accent: 'pink',
      layout: 'list',
      avatar: avatarSeftky,
      categories: ['Услуги'],
      wallet: '0x51c7e2a90f4b3d86c1e7a2054f9b8d3e6a0c7f22',
    },
  ],
  products: [
    { id: 'p1', shopId: 'harbor', category: 'Оружие', name: 'Пистолет 9 мм', price: 2400, qty: 3, image: 'pistol-9mm', desc: 'Чистый, без номеров. Один магазин в комплекте. Передача через тайник, координаты пришлю в чат после оплаты.' },
    { id: 'p2', shopId: 'harbor', category: 'Патроны', name: 'Патроны 9 мм ×50', price: 180, qty: 20, image: 'ammo-9mm', desc: 'Коробка на 50 патронов.' },
    { id: 'p3', shopId: 'harbor', category: 'Броня', name: 'Бронежилет', price: 900, qty: 4, image: 'vest', desc: 'Лёгкий, скрытого ношения.' },
    { id: 'p11', shopId: 'harbor', category: 'Оружие', name: 'Узи', price: 3200, qty: 2, image: 'uzi', desc: 'Компактный пистолет-пулемёт, два магазина в комплекте. Передача через тайник.' },
    { id: 'p12', shopId: 'harbor', category: 'Ножи', name: 'Кукри', price: 450, qty: 6, image: 'kukri', desc: 'Нож-кукри с тяжёлым изогнутым клинком, прорезиненная рукоять.' },
    { id: 'p5', shopId: 'harbor', category: 'Инструменты', name: 'Отмычка × 5', price: 350, qty: 12, image: 'lockpick', desc: 'Набор из пяти штук.' },
    { id: 'h1', shopId: 'harbor', category: 'Взлом', name: 'Глушилка сигнализации', price: 1800, qty: 2, desc: 'Глушит сигнализацию авто в радиусе 15 м. Заряда хватает на час.' },
    { id: 'h2', shopId: 'harbor', category: 'Электроника', name: 'Сканер полиции', price: 1100, qty: 5, desc: 'Слушает полицейские частоты. Наушник в комплекте.' },
    { id: 'h3', shopId: 'harbor', category: 'Документы', name: 'Чистое удостоверение', price: 2600, qty: 1, desc: 'Бланк без истории. Фото и данные впишем под вас.' },
    { id: 'h4', shopId: 'harbor', category: 'Транспорт', name: 'Номера на день', price: 400, qty: 8, desc: 'Пара номерных знаков, не числятся в розыске.' },
    { id: 'h5', shopId: 'harbor', category: 'Медицина', name: 'Аптечка', price: 250, qty: 15, desc: 'Бинты, жгут, обезболивающее.' },
    { id: 'h6', shopId: 'harbor', category: 'Связь', name: 'Одноразовый телефон', price: 300, qty: 10, desc: 'Чистая сим-карта, без привязки к имени.' },
    { id: 'h7', shopId: 'harbor', category: 'Услуги', name: 'Водитель на вечер', price: 1500, qty: 3, desc: 'Довезу и подожду. Без вопросов.' },
    { id: 'p6', shopId: 'rust', category: 'Инструменты', name: 'Отмычка × 5', price: 350, qty: 8, image: 'lockpick', desc: 'Набор из пяти штук.' },
    { id: 'p7', shopId: 'rust', category: 'Инструменты', name: 'Болторез', price: 600, qty: 3, desc: 'Перекусывает цепи и замки.' },
    { id: 'p8', shopId: 'owl', category: 'Инструменты', name: 'Отмычка × 5', price: 320, qty: 6, image: 'lockpick', desc: 'Набор из пяти штук.' },
    { id: 'p9', shopId: 'owl', category: 'Документы', name: 'Поддельный номер', price: 500, qty: 2, desc: 'Номерной знак, любой штат.' },
    { id: 'p10', shopId: 'ghost', category: 'Услуги', name: 'Водитель на вечер', price: 800, qty: 5, desc: 'Заберу и отвезу, без вопросов.' },
  ],
  reviews: [
    { id: 'r1', shopId: 'harbor', author: 'night_fox', stars: 5, when: 'сегодня', text: 'Всё на месте, тайник нашёл с первого раза. Буду брать ещё.' },
    { id: 'r2', shopId: 'harbor', author: 'ghost_runner', stars: 4, when: 'вчера', text: 'Всё быстро, место нашёл сразу. Минус звезда за ожидание.' },
    { id: 'r3', shopId: 'harbor', author: 'cold_hands', stars: 1, when: 'на этой неделе', text: 'Деньги ушли, товар так и не положили. Продавец не отвечает.' },
    { id: 'r4', shopId: 'harbor', author: 'lowkey', stars: 5, when: 'на этой неделе', text: 'Нормально.' },
    { id: 'r5', shopId: 'rust', author: 'lowkey', stars: 5, when: 'вчера', text: 'Отмычки рабочие.' },
    { id: 'r6', shopId: 'owl', author: 'silent_k', stars: 3, when: 'на этой неделе', text: 'Долго отвечали, но товар норм.' },
  ],
  orders: [
    {
      id: 4471,
      shopId: 'harbor',
      productName: 'Пистолет 9 мм',
      qty: 1,
      total: 2400,
      buyer: 'ghost_runner',
      when: 'сегодня',
      paidAt: 'сегодня, 15:02',
      contact: 'chat',
      unreadBuyer: 1,
      unreadSeller: 0,
      reviewStars: 4,
      messages: [
        { id: 'm1', from: 'harbor_master', text: 'Оплату вижу. Положу в течение часа, скину место сюда.', time: '15:04' },
        { id: 'm2', from: 'ghost_runner', text: 'Ок, жду.', time: '15:05' },
        { id: 'm3', from: 'harbor_master', text: 'Готово. Мусорный бак за заправкой на Гроув-стрит, под крышкой.', time: '15:41' },
      ],
    },
    {
      id: 4302,
      shopId: 'rust',
      productName: 'Отмычка × 5',
      qty: 1,
      total: 350,
      buyer: 'ghost_runner',
      when: 'вчера',
      paidAt: 'вчера, 21:10',
      contact: 'chat',
      unreadBuyer: 0,
      unreadSeller: 0,
      messages: [
        { id: 'm4', from: 'rusty', text: 'Забирай у пирса, ящик с синей меткой.', time: '21:16' },
        { id: 'm5', from: 'ghost_runner', text: 'Забрал, спасибо.', time: '21:40' },
      ],
    },
    {
      id: 3988,
      shopId: 'ghost',
      productName: 'Водитель на вечер',
      qty: 1,
      total: 800,
      buyer: 'ghost_runner',
      when: '6 ноября',
      paidAt: '6 ноября, 19:30',
      contact: 'chat',
      unreadBuyer: 0,
      unreadSeller: 0,
      reviewStars: 5,
      messages: [{ id: 'm6', from: 'phantom', text: 'Буду у мотеля в 20:00.', time: '19:31' }],
    },
    {
      id: 4480,
      shopId: 'harbor',
      productName: 'Бронежилет',
      qty: 1,
      total: 900,
      buyer: 'night_fox',
      when: '3 мин назад',
      paidAt: 'сегодня, 16:12',
      contact: 'chat',
      unreadBuyer: 0,
      unreadSeller: 1,
      messages: [{ id: 'm7', from: 'night_fox', text: 'Оплатил, жду координаты.', time: '16:12' }],
    },
    {
      id: 4476,
      shopId: 'harbor',
      productName: 'Патроны 9 мм ×50',
      qty: 2,
      total: 360,
      buyer: 'silent_k',
      when: '20 мин назад',
      paidAt: 'сегодня, 15:55',
      contact: 'contacts',
      contactText: 'Тел. 555-0142\nВстреча у доков на Элизиан-айленд после 22:00, серый седан.',
      unreadBuyer: 0,
      unreadSeller: 1,
      messages: [],
    },
  ],
  nextOrderId: 4481,
};

/** Ник: 3–20 символов, латиница в нижнем регистре, цифры и _ */
export function isValidNick(nick: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(nick);
}

export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
