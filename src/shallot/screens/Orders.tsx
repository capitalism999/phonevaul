import { useEffect, useRef, useState } from 'react';
import { formatSpaced } from '../../utils/format';
import { Ico, Star } from '../icons';
import { useShallot } from '../store';
import { Btn, Field, Footer, Header, Screen, ShopAvatar, Thumb } from '../ui';

/** 3.1 Мои покупки */
export function PurchasesScreen() {
  const { state, push } = useShallot();
  const orders = state.orders.filter((o) => o.buyer === state.activeNick);

  return (
    <Screen tabbar>
      <div className="sh-pad sh-stack-12">
        <h1 className="sh-title sh-title--page">Мои покупки</h1>
        {orders.length === 0 && (
          <div className="sh-empty">
            <span className="sh-empty__icon">{Ico.bag(28)}</span>
            <h2 className="sh-empty__title">Покупок пока нет</h2>
            <p className="sh-empty__text">Заказы и чаты с продавцами появятся здесь.</p>
          </div>
        )}
        {orders.map((o) => {
          const shop = state.shops.find((s) => s.id === o.shopId);
          const last = [...o.messages].reverse().find((m) => m.from !== state.activeNick);
          return (
            <button key={o.id} className="sh-order-card" onClick={() => push({ name: 'order', orderId: o.id })}>
              <span className="sh-row-between">
                <span className="sh-muted sh-small sh-mono">
                  #{o.id} · {o.when}
                </span>
                {o.unreadBuyer > 0 ? (
                  <span className="sh-badge">{o.unreadBuyer} новое</span>
                ) : o.reviewStars ? (
                  <span className="sh-muted sh-small sh-inline">
                    ваш отзыв <Star size={12} /> {o.reviewStars}
                  </span>
                ) : (
                  <span className="sh-lime sh-small">Можно оставить отзыв</span>
                )}
              </span>
              <span className="sh-order-card__main">
                <Thumb size={40} />
                <span className="sh-listrow__text">
                  <span className="sh-listrow__title">
                    {o.productName} × {o.qty}
                  </span>
                  <span className="sh-muted sh-small">{shop?.name ?? 'магазин удалён'}</span>
                </span>
                <span className="sh-mono">{formatSpaced(o.total)}</span>
              </span>
              {o.unreadBuyer > 0 && last && <span className="sh-order-card__quote">«{last.text}»</span>}
            </button>
          );
        })}
      </div>
    </Screen>
  );
}

/** 2.5 Заказ и чат — для покупателя и для продавца */
export function OrderScreen({ orderId }: { orderId: number }) {
  const { state, push, sendMessage, markRead } = useShallot();
  const order = state.orders.find((o) => o.id === orderId);
  const shop = state.shops.find((s) => s.id === order?.shopId);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const role: 'buyer' | 'seller' = order?.buyer === state.activeNick ? 'buyer' : 'seller';
  const unread = role === 'buyer' ? order?.unreadBuyer : order?.unreadSeller;

  useEffect(() => {
    if (unread) markRead(orderId, role);
  }, [unread, orderId, role, markRead]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [order?.messages.length]);

  if (!order) return null;
  const other = role === 'buyer' ? `${shop?.name ?? 'магазин'} · @${shop?.ownerNick ?? '—'}` : `покупатель @${order.buyer}`;

  const send = () => {
    const t = text.trim();
    if (!t) return;
    sendMessage(orderId, t);
    setText('');
  };

  return (
    <Screen className="sh-chat-screen">
      <Header
        title={
          <>
            Заказ <span className="sh-mono">#{order.id}</span>
          </>
        }
        sub={other}
        right={
          role === 'buyer' && !order.reviewStars && shop ? (
            <Btn variant="secondary" size="sm" onClick={() => push({ name: 'review', orderId })}>
              Отзыв
            </Btn>
          ) : undefined
        }
      />

      <div className="sh-pad">
        <div className="sh-order-sum">
          <Thumb size={40} />
          <span className="sh-listrow__text">
            <span className="sh-listrow__title">
              {order.productName} × {order.qty}
            </span>
            <span className="sh-muted sh-small">оплачено {order.paidAt}</span>
          </span>
          <span className="sh-mono sh-lime">{role === 'seller' ? '+' : ''}{formatSpaced(order.total)}</span>
        </div>
      </div>

      <div className="sh-chat" ref={listRef}>
        <span className="sh-chat__note">Чат анонимный: собеседник видит только ник</span>
        {order.messages.map((m) => {
          const mine = m.from === state.activeNick;
          return (
            <div key={m.id} className={`sh-bubble ${mine ? 'sh-bubble--mine' : ''}`}>
              <span className="sh-bubble__text">{m.text}</span>
              <span className="sh-bubble__time">{m.time}</span>
            </div>
          );
        })}
      </div>

      <form
        className="sh-composer"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label htmlFor="sh-msg" className="sh-sr">
          Сообщение
        </label>
        <input
          id="sh-msg"
          className="sh-composer__input"
          placeholder="Сообщение"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="sh-composer__send" aria-label="Отправить" disabled={!text.trim()}>
          {Ico.send(20)}
        </button>
      </form>
    </Screen>
  );
}

/** 3.2 Отзыв по заказу */
export function ReviewScreen({ orderId }: { orderId: number }) {
  const { state, addReview } = useShallot();
  const order = state.orders.find((o) => o.id === orderId);
  const shop = state.shops.find((s) => s.id === order?.shopId);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  if (!order || !shop) return null;

  const labels = ['Ужасно', 'Плохо', 'Нормально', 'Хорошо', 'Отлично'];
  const shown = hover || stars;

  return (
    <Screen>
      <Header title="Отзыв о магазине" />
      <div className="sh-pad sh-stack-20">
        <div className="sh-order-sum">
          <Thumb size={40} />
          <span className="sh-listrow__text">
            <span className="sh-listrow__title">{shop.name}</span>
            <span className="sh-muted sh-small">
              заказ <span className="sh-mono">#{order.id}</span> · {order.productName}
            </span>
          </span>
        </div>

        <fieldset className="sh-fieldset">
          <legend className="sh-field__label">Оценка</legend>
          <div className="sh-rate" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                className={`sh-rate__star ${i <= shown ? 'sh-rate__star--on' : ''}`}
                aria-label={`${i} из 5`}
                onMouseEnter={() => setHover(i)}
                onClick={() => setStars(i)}
              >
                <Star size={32} />
              </button>
            ))}
            <span className="sh-muted sh-small">{shown ? labels[shown - 1] : ''}</span>
          </div>
        </fieldset>

        <Field label="Комментарий" htmlFor="sh-review">
          <textarea
            id="sh-review"
            className="sh-input sh-textarea"
            rows={4}
            placeholder="Как прошла сделка?"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      </div>

      <Footer>
        <span className="sh-muted sh-small sh-center">Отзыв публикуется от вашего ника. По одному заказу — один отзыв.</span>
        <Btn disabled={!stars} onClick={() => addReview(orderId, stars, text.trim() || labels[stars - 1])}>
          Опубликовать отзыв
        </Btn>
      </Footer>
    </Screen>
  );
}

/** Чаты: все переписки по заказам — где вы покупатель и где продавец */
export function ChatsScreen() {
  const { state, myShop, push } = useShallot();
  const me = state.activeNick;

  const chats = state.orders
    .filter((o) => o.contact === 'chat' && (o.buyer === me || (myShop && o.shopId === myShop.id)))
    .map((o) => {
      const shop = state.shops.find((s) => s.id === o.shopId);
      const role: 'buyer' | 'seller' = o.buyer === me ? 'buyer' : 'seller';
      const last = o.messages[o.messages.length - 1];
      const unread = role === 'buyer' ? o.unreadBuyer : o.unreadSeller;
      return { o, shop, role, last, unread };
    })
    // сначала непрочитанные, затем свежие заказы
    .sort((a, b) => (b.unread > 0 ? 1 : 0) - (a.unread > 0 ? 1 : 0) || b.o.id - a.o.id);

  return (
    <Screen tabbar>
      <div className="sh-pad sh-stack-12">
        <h1 className="sh-title sh-title--page">Чаты</h1>
        {chats.length === 0 ? (
          <div className="sh-empty">
            <span className="sh-empty__icon">{Ico.chat(28)}</span>
            <h2 className="sh-empty__title">Чатов пока нет</h2>
            <p className="sh-empty__text">Анонимный чат открывается после оплаты заказа — с продавцом или с покупателем.</p>
          </div>
        ) : (
          <div className="sh-stack-4">
            {chats.map(({ o, shop, role, last, unread }) => {
              const title = role === 'buyer' ? (shop?.name ?? 'магазин удалён') : `@${o.buyer}`;
              const preview = last ? `${last.from === me ? 'Вы: ' : ''}${last.text}` : 'Сообщений пока нет';
              return (
                <button key={o.id} className="sh-listrow sh-chatrow" onClick={() => push({ name: 'order', orderId: o.id, from: 'chats' })}>
                  {role === 'buyer' && shop ? (
                    <ShopAvatar shop={shop} size={44} />
                  ) : (
                    <span className={`sh-avatar ${unread ? 'sh-avatar--active' : ''}`} style={{ width: 44, height: 44, fontSize: 17 }} aria-hidden>
                      {title.replace('@', '')[0]?.toUpperCase()}
                    </span>
                  )}
                  <span className="sh-listrow__text">
                    <span className="sh-row-between">
                      <span className="sh-listrow__title">{title}</span>
                      <span className="sh-muted sh-small">{last?.time ?? ''}</span>
                    </span>
                    <span className="sh-row-between">
                      <span className={`sh-small sh-ellipsis ${unread ? '' : 'sh-muted'}`}>{preview}</span>
                      {unread > 0 && <span className="sh-badge sh-badge--count">{unread}</span>}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Screen>
  );
}
