import { useEffect, useRef, useState } from 'react';
import type { Product, Shop } from '../data';
import { Ico, Star } from '../icons';
import { useShallot } from '../store';
import { Btn, Footer, Header, MonoAmount, Notice, ProductImage, ProductThumb, Rating, Screen, ShopAvatar, ShopCover, ShopStatus, accentColor, hasCover, usdl } from '../ui';

/** 2.2 Витрина магазина · 7.2 Магазин закрыт */
export function ShopScreen({ shopId }: { shopId: string }) {
  const { state, push, back } = useShallot();
  const shop = state.shops.find((s) => s.id === shopId);
  const [tab, setTab] = useState(0);
  const chips = useChipScroller(tab);
  if (!shop) return null;

  const accent = accentColor(shop.accent);
  const categories = shop.categories.filter((c) => state.products.some((p) => p.shopId === shop.id && p.category === c));
  const current = categories[Math.min(tab, categories.length - 1)];
  const products = state.products.filter((p) => p.shopId === shop.id && p.category === current);

  return (
    <Screen className={hasCover(shop) ? 'sh-screen--bleed' : ''} accent={accent}>
      {hasCover(shop) ? (
        <ShopCover shop={shop} height={184} topInset={44}>
          <button className="sh-iconbtn sh-iconbtn--float" onClick={back} aria-label="Назад" title="Назад (Esc)">
            {Ico.back(20)}
          </button>
        </ShopCover>
      ) : (
        // фона нет — без пустой обложки: только кнопка «назад», контент поднимается вверх
        <div className="sh-header">
          <button className="sh-iconbtn" onClick={back} aria-label="Назад" title="Назад (Esc)">
            {Ico.back(20)}
          </button>
        </div>
      )}

      <div className={`sh-pad sh-stack-8 sh-shop__info ${hasCover(shop) ? '' : 'sh-shop__info--plain'}`}>
        <div className="sh-row-between">
          <span className="sh-shop__name">
            <ShopAvatar shop={shop} size={40} />
            <h1 className="sh-title">{shop.name}</h1>
          </span>
          <Rating shop={shop} />
        </div>
        <span className="sh-small">
          <ShopStatus shop={shop} withSeen={false} />
          <span className="sh-muted"> · {shop.seen} · @{shop.ownerNick}</span>
        </span>
        <p className="sh-text">{shop.desc}</p>
        {!shop.open && (
          <Notice tone="red">
            <b>Магазин закрыт.</b> Товары можно смотреть, но купить сейчас нельзя.
          </Notice>
        )}
      </div>

      {categories.length > 0 ? (
        <>
          <div ref={chips.ref} onScroll={chips.update} className={`sh-chips sh-pad sh-chips--scroll ${chips.edges}`} role="tablist" aria-label="Категории">
            {categories.map((c, i) => (
              <button
                key={c}
                role="tab"
                aria-selected={c === current}
                className={`sh-chip ${c === current ? 'sh-chip--active' : ''}`}
                style={c === current ? { background: accent, color: '#0A0A0B' } : undefined}
                onClick={() => setTab(i)}
              >
                {c}
              </button>
            ))}
          </div>

          <div className={`sh-pad ${shop.layout === 'grid' ? 'sh-grid' : 'sh-stack-8'}`}>
            {products.map((p) => (
              <ProductTile key={p.id} product={p} shop={shop} layout={shop.layout} onOpen={() => push({ name: 'product', productId: p.id })} />
            ))}
          </div>
        </>
      ) : (
        <div className="sh-pad sh-shop__empty">
          <div className="sh-empty-card">
            <span className="sh-muted">{Ico.box(22)}</span>
            <span className="sh-muted sh-small">В магазине пока нет товаров</span>
          </div>
        </div>
      )}

      <ShopReviewsPreview shop={shop} onAll={() => push({ name: 'reviews', shopId: shop.id })} />
    </Screen>
  );
}

/**
 * Горизонтальная лента категорий: затухание по краям, где есть скрытые чипы,
 * и автопрокрутка к выбранному чипу.
 */
function useChipScroller(active: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState('');
  const update = () => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdges(`${left ? 'sh-chips--fade-l' : ''} ${right ? 'sh-chips--fade-r' : ''}`.trim());
  };
  useEffect(() => {
    const el = ref.current;
    const chip = el?.children[active] as HTMLElement | undefined;
    if (el && chip) {
      const target = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2;
      el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    }
    update();
  }, [active]);

  // мышь в браузере/FiveM: колесо крутит ленту вбок, лента тянется перетаскиванием
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const max = el.scrollWidth - el.clientWidth;
      const next = Math.min(max, Math.max(0, el.scrollLeft + e.deltaY));
      if (next === el.scrollLeft) return; // упёрлись в край — пусть крутится экран
      e.preventDefault();
      el.scrollLeft = next;
    };
    let startX = 0;
    let startLeft = 0;
    let dragging = false;
    let moved = false;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 5) return;
      moved = true;
      el.classList.add('sh-chips--dragging');
      el.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      dragging = false;
      el.classList.remove('sh-chips--dragging');
    };
    // после перетаскивания клик по чипу не срабатывает
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('click', onClick, true);
    };
  }, []);

  return { ref, edges, update };
}

/** Блок отзывов внизу витрины: оценка, последние отзывы и переход ко всем */
function ShopReviewsPreview({ shop, onAll }: { shop: Shop; onAll: () => void }) {
  const { state } = useShallot();
  const reviews = state.reviews.filter((r) => r.shopId === shop.id);
  const latest = reviews.slice(0, 2);

  return (
    <section className="sh-pad sh-stack-12 sh-shop__reviews">
      <div className="sh-row-between">
        <h2 className="sh-subtitle">Отзывы</h2>
        <Rating shop={shop} />
      </div>
      {latest.length === 0 ? (
        <p className="sh-muted sh-small">Отзывов пока нет. Их оставляют покупатели после заказа.</p>
      ) : (
        latest.map((r) => (
          <div key={r.id} className="sh-review">
            <div className="sh-row-between">
              <span className="sh-review__author">@{r.author}</span>
              <span className="sh-muted sh-small">{r.when}</span>
            </div>
            <Stars value={r.stars} />
            <p className="sh-text">{r.text}</p>
          </div>
        ))
      )}
      {shop.reviewsCount > latest.length && (
        <Btn variant="secondary" onClick={onAll}>
          Все отзывы · {shop.reviewsCount}
        </Btn>
      )}
    </section>
  );
}

function ProductTile({ product, shop, layout, onOpen }: { product: Product; shop: Shop; layout: 'grid' | 'list'; onOpen: () => void }) {
  const out = product.qty === 0;
  const accent = accentColor(shop.accent);
  const stock = !shop.open ? 'магазин закрыт' : out ? 'нет в наличии' : `в наличии: ${product.qty}`;
  const stockTone = !shop.open || out ? 'sh-red' : 'sh-muted';

  if (layout === 'list') {
    return (
      <button className={`sh-listrow sh-listrow--card ${out ? 'sh-dim' : ''}`} onClick={onOpen}>
        <ProductThumb product={product} size={44} />
        <span className="sh-listrow__text">
          <span className="sh-listrow__title">{product.name}</span>
          <span className={`sh-small ${stockTone}`}>{stock}</span>
        </span>
        <span className="sh-mono" style={{ color: shop.open && !out ? accent : 'var(--sh-muted)' }}>
          {usdl(product.price)}
        </span>
      </button>
    );
  }

  return (
    <button className={`sh-tile ${out ? 'sh-dim' : ''}`} onClick={onOpen}>
      <span className="sh-tile__img">
        <ProductImage product={product} />
      </span>
      <span className="sh-tile__body">
        <span className="sh-tile__name">{product.name}</span>
        <span className="sh-mono" style={{ color: shop.open && !out ? accent : 'var(--sh-muted)' }}>
          {usdl(product.price)}
        </span>
        <span className={`sh-small ${stockTone}`}>{stock}</span>
      </span>
    </button>
  );
}

/** 7.1 Отзывы магазина */
export function ReviewsScreen({ shopId }: { shopId: string }) {
  const { state } = useShallot();
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return null;
  const reviews = state.reviews.filter((r) => r.shopId === shopId);

  return (
    <Screen>
      <Header title={`Отзывы · ${shop.name}`} />
      <div className="sh-pad sh-stack-16">
        <div className="sh-card sh-reviews-summary">
          <div className="sh-reviews-summary__score">
            <span className="sh-reviews-summary__big">{shop.reviewsCount ? shop.rating.toFixed(1) : '—'}</span>
            <span className="sh-muted sh-small">{shop.reviewsCount} отзывов</span>
          </div>
          <div className="sh-bars">
            {shop.distribution.map((pct, i) => (
              <div key={i} className="sh-bars__row">
                <span>{5 - i}</span>
                <span className="sh-bars__track">
                  <span className="sh-bars__fill" style={{ width: `${pct}%` }} />
                </span>
              </div>
            ))}
          </div>
        </div>

        {reviews.length === 0 && <p className="sh-muted sh-small">Отзывов пока нет.</p>}
        {reviews.map((r) => (
          <div key={r.id} className="sh-review">
            <div className="sh-row-between">
              <span className="sh-review__author">@{r.author}</span>
              <span className="sh-muted sh-small">{r.when}</span>
            </div>
            <Stars value={r.stars} />
            <p className="sh-text">{r.text}</p>
          </div>
        ))}
      </div>
    </Screen>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="sh-stars" aria-label={`${value} из 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= value ? 'sh-stars__on' : 'sh-stars__off'}>
          <Star size={size} />
        </span>
      ))}
    </span>
  );
}

/** 2.3 Карточка товара */
export function ProductScreen({ productId }: { productId: string }) {
  const { state, openSheet, back, push, me } = useShallot();
  const product = state.products.find((p) => p.id === productId);
  const shop = state.shops.find((s) => s.id === product?.shopId);
  if (!product || !shop) return null;

  const accent = accentColor(shop.accent);
  const own = shop.ownerNick === me.nick;
  const disabledReason = !shop.open ? 'Магазин закрыт' : product.qty === 0 ? 'Нет в наличии' : own ? 'Это ваш магазин' : '';

  return (
    <Screen className="sh-screen--bleed" accent={accent}>
      <div className="sh-product__img">
        <button className="sh-iconbtn sh-iconbtn--float" onClick={back} aria-label="Назад к магазину" title="Назад (Esc)">
          {Ico.back(20)}
        </button>
        <span className="sh-product__ph">
          <ProductImage product={product} iconSize={56} />
        </span>
      </div>

      <div className="sh-pad sh-stack-12 sh-product__body">
        <button className="sh-crumb" onClick={() => push({ name: 'shop', shopId: shop.id })}>
          {shop.name} · {product.category}
        </button>
        <h1 className="sh-title">{product.name}</h1>
        <div className="sh-row-between">
          <span style={{ color: accent }}>
            <MonoAmount value={product.price} className="sh-price" />
          </span>
          <span className={`sh-pill sh-pill--muted ${product.qty === 0 ? 'sh-red' : ''}`}>
            {product.qty === 0 ? 'нет в наличии' : `в наличии: ${product.qty}`}
          </span>
        </div>
        <p className="sh-text">{product.desc}</p>
      </div>

      <Footer>
        <Btn onClick={() => openSheet({ kind: 'buy', productId: product.id })} disabled={!!disabledReason}>
          {disabledReason || 'Купить'}
        </Btn>
      </Footer>
    </Screen>
  );
}
