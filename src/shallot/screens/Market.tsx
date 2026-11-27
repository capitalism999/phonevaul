import { useState } from 'react';
import { Ico } from '../icons';
import { useShallot } from '../store';
import { Btn, Pill, Rating, Screen, SectionTitle, ShopAvatar, ShopStatus } from '../ui';

/** 2.1 Главная: магазины · 7.3 Поиск: ничего не найдено */
export function MarketScreen() {
  const { state, me, push } = useShallot();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const found = state.shops.filter((s) => s.name.toLowerCase().includes(q));
  // Продвигаемые магазины стоят первыми, но никак не помечаются
  const now = Date.now();
  const isPromoted = (until?: number) => (until && until > now ? until : 0);
  const list = [...found].sort((a, b) => isPromoted(b.promotedUntil) - isPromoted(a.promotedUntil));

  return (
    <Screen tabbar>
      <div className="sh-pad sh-stack-16">
        <div className="sh-market__top">
          <span className="sh-logo-text">
            shallot_<span className="sh-lime">market</span>
          </span>
          <Pill tone="muted">@{me.nick}</Pill>
        </div>

        <div className="sh-search">
          {Ico.search(18)}
          <label htmlFor="sh-q" className="sh-sr">
            Поиск по названию магазина
          </label>
          <input
            id="sh-q"
            type="search"
            className="sh-search__input"
            placeholder="Поиск магазина по названию"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button className="sh-link" onClick={() => setQuery('')}>
              Отмена
            </button>
          )}
        </div>

        {q && found.length === 0 ? (
          <div className="sh-empty">
            <span className="sh-empty__icon">{Ico.noSearch(28)}</span>
            <h2 className="sh-empty__title">Магазинов не найдено</h2>
            <p className="sh-empty__text">Поиск идёт только по названиям магазинов, не по товарам. Попробуйте другое название.</p>
            <Btn variant="secondary" size="sm" onClick={() => setQuery('')}>
              Все магазины
            </Btn>
          </div>
        ) : (
          <>
            <div className="sh-stack-4">
              <SectionTitle>{q ? `Найдено · ${found.length}` : 'Все магазины'}</SectionTitle>
              {list.map((shop) => (
                <button key={shop.id} className="sh-listrow" onClick={() => push({ name: 'shop', shopId: shop.id })}>
                  <ShopAvatar shop={shop} size={48} />
                  <span className="sh-listrow__text">
                    <span className="sh-listrow__title">{shop.name}</span>
                    <ShopStatus shop={shop} />
                  </span>
                  <Rating shop={shop} compact />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}
