import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fetchNui, isEnvBrowser } from '../utils/nui';
import { initialState, nowTime, PRICES, PROMO_OPTIONS, type Order, type Product, type Profile, type ShallotState, type Shop } from './data';

/* ================= Навигация ================= */

export type Tab = 'market' | 'purchases' | 'chats' | 'seller' | 'profiles';

export type Route =
  | { name: 'entry' }
  | { name: 'market'; query?: string }
  | { name: 'shop'; shopId: string }
  | { name: 'reviews'; shopId: string }
  | { name: 'product'; productId: string }
  | { name: 'order'; orderId: number; from?: Tab }
  | { name: 'chats' }
  | { name: 'purchases' }
  | { name: 'review'; orderId: number }
  | { name: 'seller' }
  | { name: 'shopCreate' }
  | { name: 'productEdit'; productId?: string }
  | { name: 'promote' }
  | { name: 'sellerOrder'; orderId: number }
  | { name: 'sellerProducts' }
  | { name: 'shopSettings' }
  | { name: 'profiles' }
  | { name: 'profileNew' }
  | { name: 'profileEdit'; nick: string };

/* ================= Шторки ================= */

export interface PaySpec {
  /** Что оплачиваем — уходит в Lua как reason */
  reason: 'entry' | 'profile' | 'shop' | 'promote' | 'purchase';
  amount: number;
  rows: [string, string][];
  note: string;
  onPaid: () => void;
}

export type Sheet =
  | { kind: 'pay'; spec: PaySpec }
  | { kind: 'buy'; productId: string }
  | { kind: 'noFunds'; need: number }
  | { kind: 'deleteProfile'; nick: string }
  | { kind: 'deleteShop'; shopId: string };

export interface Banner {
  id: number;
  title: string;
  text: string;
  orderId?: number;
}

/** Оформление: modern — Shallot, retro — Shallot 99 (олдскульный даркнет) */
export type Variant = 'modern' | 'retro';

const STORAGE_KEYS: Record<Variant, string> = { modern: 'shallot:state', retro: 'shallot:retro-state' };

function loadState(key: string): ShallotState {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved?.version === initialState.version) return { ...initialState, ...saved };
    }
  } catch {
    /* ignore */
  }
  return initialState;
}

/* ================= Контекст ================= */

interface Store {
  state: ShallotState;
  me: Profile;
  myShop?: Shop;
  variant: Variant;
  route: Route;
  canGoBack: boolean;
  tab: Tab;
  sheet: Sheet | null;
  banner: Banner | null;
  push: (r: Route) => void;
  replace: (r: Route) => void;
  back: () => void;
  goTab: (t: Tab) => void;
  openSheet: (s: Sheet) => void;
  closeSheet: () => void;
  dismissBanner: () => void;
  /** Запросить оплату: шторка → проверка баланса → списание → onPaid */
  requestPay: (spec: PaySpec) => void;
  confirmPay: (spec: PaySpec) => Promise<void>;
  // действия
  register: (nick: string) => void;
  buy: (productId: string, contact: 'chat' | 'contacts', contactText?: string) => void;
  sendMessage: (orderId: number, text: string) => void;
  markRead: (orderId: number, role: 'buyer' | 'seller') => void;
  addReview: (orderId: number, stars: number, text: string) => void;
  setShopOpen: (shopId: string, open: boolean) => void;
  createShop: (data: { name: string; desc: string; wallet: string }) => void;
  saveProduct: (p: Omit<Product, 'id'> & { id?: string }) => void;
  deleteProduct: (id: string) => void;
  promote: (optionId: string) => void;
  createProfile: (nick: string) => void;
  switchProfile: (nick: string) => void;
  updateProfile: (nick: string, bio: string) => void;
  deleteProfile: (nick: string) => void;
  updateShop: (shopId: string, patch: Partial<Shop>) => void;
  deleteShop: (shopId: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function useShallot(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useShallot вне ShallotProvider');
  return s;
}

const TAB_ROOT: Record<Tab, Route> = {
  market: { name: 'market' },
  purchases: { name: 'purchases' },
  seller: { name: 'seller' },
  profiles: { name: 'profiles' },
  chats: { name: 'chats' },
};

const TAB_OF: Partial<Record<Route['name'], Tab>> = {
  market: 'market',
  shop: 'market',
  reviews: 'market',
  product: 'market',
  purchases: 'purchases',
  order: 'purchases',
  chats: 'chats',
  review: 'purchases',
  seller: 'seller',
  shopCreate: 'seller',
  productEdit: 'seller',
  promote: 'seller',
  sellerOrder: 'seller',
  sellerProducts: 'seller',
  shopSettings: 'seller',
  profiles: 'profiles',
  profileNew: 'profiles',
  profileEdit: 'profiles',
};

export function ShallotProvider({ children, variant = 'modern' }: { children: ReactNode; variant?: Variant }) {
  const storageKey = STORAGE_KEYS[variant];
  const [state, setState] = useState<ShallotState>(() => loadState(storageKey));
  const [stack, setStack] = useState<Route[]>(() => [state.registered ? { name: 'market' } : { name: 'entry' }]);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const bannerTimer = useRef<number>();
  const routeRef = useRef<Route>(stack[stack.length - 1]);

  const route = stack[stack.length - 1];
  routeRef.current = route;

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, storageKey]);

  const me = state.profiles.find((p) => p.nick === state.activeNick) ?? state.profiles[0];
  const myShop = state.shops.find((s) => s.id === me?.shopId);

  /* ---- навигация ---- */
  const push = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const replace = useCallback((r: Route) => setStack((s) => [...s.slice(0, -1), r]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const goTab = useCallback((t: Tab) => setStack([TAB_ROOT[t]]), []);

  const showBanner = useCallback((b: Omit<Banner, 'id'>) => {
    window.clearTimeout(bannerTimer.current);
    setBanner({ ...b, id: Date.now() });
    bannerTimer.current = window.setTimeout(() => setBanner(null), 4500);
  }, []);

  /* ---- оплата ---- */
  const requestPay = useCallback((spec: PaySpec) => setSheet({ kind: 'pay', spec }), []);

  const confirmPay = useCallback(
    async (spec: PaySpec) => {
      if (state.wallet.balance < spec.amount) {
        setSheet({ kind: 'noFunds', need: spec.amount });
        return;
      }
      // В игре списание делает сервер: fetchNui('shallot:pay', { reason, amount }) → { ok, error? }
      if (!isEnvBrowser()) {
        const res = await fetchNui<{ ok: boolean }>('shallot:pay', { reason: spec.reason, amount: spec.amount });
        if (!res?.ok) {
          setSheet({ kind: 'noFunds', need: spec.amount });
          return;
        }
      }
      setState((s) => ({ ...s, wallet: { ...s.wallet, balance: s.wallet.balance - spec.amount } }));
      setSheet(null);
      spec.onPaid();
    },
    [state.wallet.balance],
  );

  /* ---- действия ---- */
  const register = useCallback(
    (nick: string) => {
      setState((s) => ({
        ...s,
        registered: true,
        activeNick: nick,
        profiles: s.profiles.some((p) => p.nick === nick) ? s.profiles : [{ nick, bio: '' }, ...s.profiles],
      }));
      setStack([{ name: 'market' }]);
    },
    [],
  );

  const updateOrder = (id: number, fn: (o: Order) => Order) =>
    setState((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? fn(o) : o)) }));

  const scheduleSellerReply = useCallback(
    (orderId: number, sellerNick: string, text: string) => {
      if (!isEnvBrowser()) return; // в игре отвечает живой продавец
      window.setTimeout(() => {
        setState((s) => ({
          ...s,
          orders: s.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  messages: [...o.messages, { id: `m${Date.now()}`, from: sellerNick, text, time: nowTime() }],
                  unreadBuyer: o.unreadBuyer + 1,
                }
              : o,
          ),
        }));
        const r = routeRef.current;
        if (!(r.name === 'order' && r.orderId === orderId)) {
          showBanner({ title: 'Shallot · покупки', text: `Продавец ответил по заказу #${orderId}`, orderId });
        }
      }, 2600);
    },
    [showBanner],
  );

  const buy = useCallback(
    (productId: string, contact: 'chat' | 'contacts', contactText?: string) => {
      const product = state.products.find((p) => p.id === productId);
      if (!product) return;
      const shop = state.shops.find((s) => s.id === product.shopId)!;
      const id = state.nextOrderId;
      const order: Order = {
        id,
        shopId: shop.id,
        productName: product.name,
        qty: 1,
        total: product.price,
        buyer: state.activeNick,
        when: 'сейчас',
        paidAt: `сегодня, ${nowTime()}`,
        contact,
        contactText,
        messages: [],
        unreadBuyer: 0,
        unreadSeller: 1,
      };
      setState((s) => ({
        ...s,
        nextOrderId: s.nextOrderId + 1,
        orders: [order, ...s.orders],
        products: s.products.map((p) => (p.id === productId ? { ...p, qty: Math.max(0, p.qty - 1) } : p)),
      }));
      setStack([{ name: 'purchases' }, { name: 'order', orderId: id }]);
      if (contact === 'chat') scheduleSellerReply(id, shop.ownerNick, 'Оплату вижу. Положу в течение часа, скину место сюда.');
    },
    [state, scheduleSellerReply],
  );

  const sendMessage = useCallback(
    (orderId: number, text: string) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return;
      const shop = state.shops.find((s) => s.id === order.shopId)!;
      const iAmBuyer = order.buyer === state.activeNick;
      updateOrder(orderId, (o) => ({
        ...o,
        messages: [...o.messages, { id: `m${Date.now()}`, from: state.activeNick, text, time: nowTime() }],
        unreadSeller: iAmBuyer ? o.unreadSeller + 1 : o.unreadSeller,
        unreadBuyer: iAmBuyer ? o.unreadBuyer : o.unreadBuyer + 1,
      }));
      fetchNui('shallot:message', { orderId, text });
      if (iAmBuyer && shop.ownerNick !== state.activeNick) scheduleSellerReply(orderId, shop.ownerNick, 'Принял, скоро отпишусь.');
    },
    [state, scheduleSellerReply],
  );

  const markRead = useCallback((orderId: number, role: 'buyer' | 'seller') => {
    updateOrder(orderId, (o) => (role === 'buyer' ? { ...o, unreadBuyer: 0 } : { ...o, unreadSeller: 0 }));
  }, []);

  const addReview = useCallback(
    (orderId: number, stars: number, text: string) => {
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return;
      setState((s) => {
        const shop = s.shops.find((x) => x.id === order.shopId)!;
        const count = shop.reviewsCount + 1;
        const rating = Math.round(((shop.rating * shop.reviewsCount + stars) / count) * 10) / 10;
        return {
          ...s,
          orders: s.orders.map((o) => (o.id === orderId ? { ...o, reviewStars: stars } : o)),
          shops: s.shops.map((x) => (x.id === shop.id ? { ...x, rating, reviewsCount: count } : x)),
          reviews: [{ id: `r${Date.now()}`, shopId: shop.id, author: s.activeNick, stars, text, when: 'сейчас' }, ...s.reviews],
        };
      });
      setStack([{ name: 'purchases' }]);
    },
    [state.orders],
  );

  const updateShop = useCallback((shopId: string, patch: Partial<Shop>) => {
    setState((s) => ({ ...s, shops: s.shops.map((x) => (x.id === shopId ? { ...x, ...patch } : x)) }));
  }, []);

  const setShopOpen = useCallback((shopId: string, open: boolean) => updateShop(shopId, { open }), [updateShop]);

  const createShop = useCallback((data: { name: string; desc: string; wallet: string }) => {
    setState((s) => {
      const id = `shop${Date.now()}`;
      const shop: Shop = {
        id,
        name: data.name,
        desc: data.desc,
        ownerNick: s.activeNick,
        open: true,
        seen: 'новый магазин',
        rating: 0,
        reviewsCount: 0,
        distribution: [0, 0, 0, 0, 0],
        accent: 'lime',
        layout: 'grid',
        categories: ['Товары'],
        wallet: data.wallet,
      };
      return {
        ...s,
        shops: [...s.shops, shop],
        profiles: s.profiles.map((p) => (p.nick === s.activeNick ? { ...p, shopId: id } : p)),
      };
    });
    setStack([{ name: 'seller' }]);
  }, []);

  const saveProduct = useCallback((p: Omit<Product, 'id'> & { id?: string }) => {
    setState((s) => {
      const shop = s.shops.find((x) => x.id === p.shopId);
      const shops =
        shop && !shop.categories.includes(p.category)
          ? s.shops.map((x) => (x.id === shop.id ? { ...x, categories: [...x.categories, p.category] } : x))
          : s.shops;
      if (p.id) return { ...s, shops, products: s.products.map((x) => (x.id === p.id ? { ...x, ...p, id: x.id } : x)) };
      return { ...s, shops, products: [...s.products, { ...p, id: `p${Date.now()}` }] };
    });
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setState((s) => ({ ...s, products: s.products.filter((p) => p.id !== id) }));
  }, []);

  const promote = useCallback(
    (optionId: string) => {
      const opt = PROMO_OPTIONS.find((o) => o.id === optionId)!;
      if (!myShop) return;
      updateShop(myShop.id, { promotedUntil: Date.now() + opt.days * 86_400_000 });
      setStack([{ name: 'seller' }]);
      showBanner({ title: `Shallot · ${myShop.name}`, text: `Магазин первый в списке на ${opt.label}` });
    },
    [myShop, updateShop, showBanner],
  );

  const createProfile = useCallback((nick: string) => {
    setState((s) => ({ ...s, profiles: [...s.profiles, { nick, bio: '' }], activeNick: nick }));
    setStack([{ name: 'profiles' }]);
  }, []);

  const switchProfile = useCallback((nick: string) => setState((s) => ({ ...s, activeNick: nick })), []);

  const updateProfile = useCallback((nick: string, bio: string) => {
    setState((s) => ({ ...s, profiles: s.profiles.map((p) => (p.nick === nick ? { ...p, bio } : p)) }));
  }, []);

  const deleteProfile = useCallback((nick: string) => {
    setState((s) => {
      const profile = s.profiles.find((p) => p.nick === nick);
      const profiles = s.profiles.filter((p) => p.nick !== nick);
      return {
        ...s,
        profiles,
        activeNick: s.activeNick === nick ? (profiles[0]?.nick ?? '') : s.activeNick,
        // допущение: магазин удалённого профиля закрывается
        shops: profile?.shopId ? s.shops.map((x) => (x.id === profile.shopId ? { ...x, open: false } : x)) : s.shops,
        registered: profiles.length > 0,
      };
    });
    setSheet(null);
    setStack([{ name: 'profiles' }]);
  }, []);

  const deleteShop = useCallback((shopId: string) => {
    setState((s) => ({
      ...s,
      shops: s.shops.filter((x) => x.id !== shopId),
      products: s.products.filter((p) => p.shopId !== shopId),
      reviews: s.reviews.filter((r) => r.shopId !== shopId),
      profiles: s.profiles.map((p) => (p.shopId === shopId ? { ...p, shopId: undefined } : p)),
    }));
    setSheet(null);
    setStack([{ name: 'seller' }]);
  }, []);

  // Если профилей не осталось — снова экран входа
  useEffect(() => {
    if (!state.registered && route.name !== 'entry') setStack([{ name: 'entry' }]);
  }, [state.registered, route.name]);

  const store = useMemo<Store>(
    () => ({
      state,
      me,
      myShop,
      route,
      canGoBack: stack.length > 1,
      tab: (route.name === 'order' && route.from) || TAB_OF[route.name] || 'market',
      sheet,
      banner,
      push,
      replace,
      back,
      goTab,
      openSheet: setSheet,
      closeSheet: () => setSheet(null),
      dismissBanner: () => setBanner(null),
      requestPay,
      confirmPay,
      register,
      buy,
      sendMessage,
      markRead,
      addReview,
      setShopOpen,
      createShop,
      saveProduct,
      deleteProduct,
      promote,
      createProfile,
      switchProfile,
      updateProfile,
      deleteProfile,
      updateShop,
      deleteShop,
      variant,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, me, myShop, route, stack.length, sheet, banner, requestPay, confirmPay, buy, sendMessage, addReview, promote, variant],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export { PRICES };
