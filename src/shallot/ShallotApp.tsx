import { useEffect } from 'react';
import { StatusBar } from '../components/StatusBar';
import logo from '../assets/shallot/logo.svg';
import { EntryScreen } from './screens/Entry';
import { MarketScreen } from './screens/Market';
import { ChatsScreen, OrderScreen, PurchasesScreen, ReviewScreen } from './screens/Orders';
import { ProfileEditScreen, ProfileNewScreen, ProfilesScreen } from './screens/Profiles';
import {
  ProductEditScreen,
  PromoteScreen,
  SellerOrderScreen,
  SellerProductsScreen,
  SellerScreen,
  ShopCreateScreen,
  ShopSettingsScreen,
} from './screens/Seller';
import { ProductScreen, ReviewsScreen, ShopScreen } from './screens/ShopScreens';
import { Sheets } from './sheets';
import { ShallotProvider, useShallot, type Route, type Variant } from './store';

interface ShallotAppProps {
  showStatusBar?: boolean;
  /** false — приложение свёрнуто, клавиши не обрабатываются */
  active?: boolean;
  /** Выход из приложения (Esc на корневом экране) */
  onExit?: () => void;
  /** retro — Shallot 99: тот же маркет в стилистике олдскульного даркнета */
  variant?: Variant;
}

/** Shallot — анонимный маркет (onion-браузер) */
export function ShallotApp(props: ShallotAppProps) {
  return (
    <ShallotProvider variant={props.variant}>
      <ShallotShell {...props} />
    </ShallotProvider>
  );
}

function ShallotShell({ showStatusBar = true, active = true, onExit, variant = 'modern' }: ShallotAppProps) {
  const { route, sheet, closeSheet, canGoBack, back, banner, dismissBanner, push } = useShallot();

  // Esc: закрыть шторку → назад → выйти из приложения
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (sheet) closeSheet();
      else if (canGoBack) back();
      else onExit?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, sheet, canGoBack, back, closeSheet, onExit]);

  return (
    <div className={`vault sh-app ${variant === 'retro' ? 'sh-app--retro' : ''}`}>
      {showStatusBar && <StatusBar />}
      <div key={routeKey(route)} className="sh-route">
        {renderRoute(route)}
      </div>
      <Sheets />

      {banner && (
        <button
          key={banner.id}
          className="sh-banner"
          onClick={() => {
            dismissBanner();
            if (banner.orderId) push({ name: 'order', orderId: banner.orderId });
          }}
        >
          <span className="sh-banner__icon">
            {variant === 'retro' ? <span className="sh-banner__ascii">{'>_'}</span> : <img src={logo} width={22} height={22} alt="" />}
          </span>
          <span className="sh-banner__text">
            <span className="sh-banner__meta">
              <span>{banner.title}</span>
              <span>сейчас</span>
            </span>
            <span className="sh-banner__title">{banner.text}</span>
            <span className="sh-banner__sub">Нажмите, чтобы открыть</span>
          </span>
        </button>
      )}
    </div>
  );
}

function routeKey(r: Route): string {
  return JSON.stringify(r);
}

function renderRoute(r: Route) {
  switch (r.name) {
    case 'entry':
      return <EntryScreen />;
    case 'market':
      return <MarketScreen />;
    case 'shop':
      return <ShopScreen shopId={r.shopId} />;
    case 'reviews':
      return <ReviewsScreen shopId={r.shopId} />;
    case 'product':
      return <ProductScreen productId={r.productId} />;
    case 'order':
      return <OrderScreen orderId={r.orderId} />;
    case 'purchases':
      return <PurchasesScreen />;
    case 'chats':
      return <ChatsScreen />;
    case 'review':
      return <ReviewScreen orderId={r.orderId} />;
    case 'seller':
      return <SellerScreen />;
    case 'shopCreate':
      return <ShopCreateScreen />;
    case 'productEdit':
      return <ProductEditScreen productId={r.productId} />;
    case 'promote':
      return <PromoteScreen />;
    case 'sellerOrder':
      return <SellerOrderScreen orderId={r.orderId} />;
    case 'sellerProducts':
      return <SellerProductsScreen />;
    case 'shopSettings':
      return <ShopSettingsScreen />;
    case 'profiles':
      return <ProfilesScreen />;
    case 'profileNew':
      return <ProfileNewScreen />;
    case 'profileEdit':
      return <ProfileEditScreen nick={r.nick} />;
  }
}
