import { useEffect, useRef, useState } from 'react';
import { copyToClipboard, formatSpaced } from '../../utils/format';
import { ACCENTS, PRICES, PROMO_OPTIONS } from '../data';
import { Ico, Star } from '../icons';
import { useShallot } from '../store';
import { Btn, Field, Footer, Header, Rating, Rows, Screen, SectionTitle, ShopAvatar, ShopCover, Thumb, ShopStatus, Toggle, ImagePicker, ProductImage, hasCover, readAvatar, readCover, readProductPhoto, usdl } from '../ui';

/** 4.2 Мой магазин: заказы и статус (без магазина — предложение открыть) */
export function SellerScreen() {
  const { state, me, myShop, push, setShopOpen } = useShallot();

  if (!myShop) {
    return (
      <Screen tabbar>
        <div className="sh-pad sh-stack-12">
          <h1 className="sh-title sh-title--page">Мой магазин</h1>
          <div className="sh-empty">
            <span className="sh-empty__icon">{Ico.shop(28)}</span>
            <h2 className="sh-empty__title">У @{me.nick} нет магазина</h2>
            <p className="sh-empty__text">Откройте свой магазин: товары, заказы и чат с покупателями. Оплата за каждую покупку приходит сразу на ваш кошелёк.</p>
            <Btn size="sm" onClick={() => push({ name: 'shopCreate' })}>
              Открыть магазин · {usdl(PRICES.shop)}
            </Btn>
          </div>
        </div>
      </Screen>
    );
  }

  const orders = state.orders.filter((o) => o.shopId === myShop.id);
  const fresh = orders.filter((o) => o.unreadSeller > 0).length;

  return (
    <Screen tabbar>
      <div className="sh-pad sh-stack-16">
        <div className="sh-row-between">
          <div className="sh-stack-4">
            <h1 className="sh-title sh-title--page">{myShop.name}</h1>
            <span className="sh-small sh-muted sh-inline">
              <span className="sh-amber">
                <Star size={12} />
              </span>
              {myShop.reviewsCount ? `${myShop.rating.toFixed(1)} · ${myShop.reviewsCount} отзывов` : 'нет отзывов'}
            </span>
          </div>
          <Btn variant="secondary" size="sm" onClick={() => push({ name: 'shop', shopId: myShop.id })}>
            Витрина
          </Btn>
        </div>

        <div className="sh-card sh-row-between">
          <span className="sh-stack-2">
            <span className="sh-strong">{myShop.open ? 'Магазин открыт' : 'Магазин закрыт'}</span>
            <span className="sh-muted sh-small">
              {myShop.open ? 'покупатели видят статус «Открыт»' : 'товары видны, купить нельзя'}
            </span>
          </span>
          <Toggle checked={myShop.open} onChange={(v) => setShopOpen(myShop.id, v)} label="Магазин открыт" />
        </div>

        <div className="sh-quick">
          <button className="sh-quick__item" onClick={() => push({ name: 'sellerProducts' })}>
            {Ico.box(22)}Товары
          </button>
          <button className="sh-quick__item" onClick={() => push({ name: 'promote' })}>
            {Ico.rocket(22)}Продвинуть
          </button>
          <button className="sh-quick__item" onClick={() => push({ name: 'shopSettings' })}>
            {Ico.gear(22)}Настройки
          </button>
        </div>

        <div className="sh-stack-4">
          <SectionTitle right={fresh > 0 ? <span className="sh-badge">{fresh} новых</span> : undefined}>Заказы</SectionTitle>
          {orders.length === 0 && <p className="sh-muted sh-small">Заказов пока нет.</p>}
          {orders.map((o) => (
            <button
              key={o.id}
              className="sh-listrow"
              onClick={() => push(o.contact === 'chat' ? { name: 'order', orderId: o.id } : { name: 'sellerOrder', orderId: o.id })}
            >
              <span className={`sh-dot ${o.unreadSeller ? 'sh-dot--on' : ''}`} aria-label={o.unreadSeller ? 'новый' : undefined} />
              <span className="sh-listrow__text">
                <span className="sh-listrow__title">
                  {o.productName} × {o.qty}
                </span>
                <span className="sh-muted sh-small">
                  <span className="sh-mono">#{o.id}</span> · {o.contact === 'contacts' ? 'контакты: оставил' : `@${o.buyer}`} · {o.when}
                </span>
              </span>
              <span className={`sh-mono ${o.unreadSeller ? 'sh-lime' : 'sh-muted'}`}>+{formatSpaced(o.total)}</span>
            </button>
          ))}
        </div>
      </div>
    </Screen>
  );
}

/** 4.1 Создание магазина */
export function ShopCreateScreen() {
  const { state, me, requestPay, createShop } = useShallot();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [wallet, setWallet] = useState(state.wallet.address);
  const walletOk = /^0x[0-9a-fA-F]{40}$/.test(wallet.trim());
  const nameTaken = state.shops.some((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  const valid = name.trim().length >= 3 && !nameTaken && walletOk;

  const pay = () =>
    requestPay({
      reason: 'shop',
      amount: PRICES.shop,
      rows: [
        ['За что', 'Открытие магазина'],
        ['Магазин', name.trim()],
        ['Профиль', `@${me.nick}`],
      ],
      note: 'Списание произойдёт сразу.',
      onPaid: () => createShop({ name: name.trim(), desc: desc.trim(), wallet: wallet.trim() }),
    });

  return (
    <Screen>
      <Header title="Открыть магазин" />
      <div className="sh-pad sh-stack-16">
        <button className="sh-upload" type="button">
          {Ico.image(22)}
          Фон магазина · загрузить
        </button>
        <Field label="Название" htmlFor="sh-sname" tone={nameTaken ? 'error' : undefined} hint={nameTaken ? 'Магазин с таким названием уже есть' : undefined}>
          <input id="sh-sname" className="sh-input" placeholder="Тихая гавань" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Описание" htmlFor="sh-sdesc">
          <textarea
            id="sh-sdesc"
            className="sh-input sh-textarea"
            rows={3}
            placeholder="Как передаёте товар, когда на связи"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </Field>
        <Field
          label="Кошелёк для оплат"
          htmlFor="sh-swallet"
          tone={walletOk ? undefined : 'error'}
          hint={walletOk ? 'Сюда сразу приходит USDL за каждую покупку в магазине.' : 'Адрес должен начинаться с 0x и содержать 42 символа'}
        >
          <input id="sh-swallet" className="sh-input sh-input--mono sh-input--sm" value={wallet} onChange={(e) => setWallet(e.target.value)} />
        </Field>
      </div>
      <Footer>
        <Rows rows={[['Открытие магазина', usdl(PRICES.shop)]]} />
        <Btn onClick={pay} disabled={!valid}>
          Оплатить и открыть
        </Btn>
      </Footer>
    </Screen>
  );
}

/** 4.3 Новый товар / редактирование */
export function ProductEditScreen({ productId }: { productId?: string }) {
  const { state, myShop, saveProduct, back } = useShallot();
  const existing = state.products.find((p) => p.id === productId);
  const [category, setCategory] = useState(existing?.category ?? myShop?.categories[0] ?? 'Товары');
  // Новая вкладка: текст в поле — черновик; вкладка добавляется только по Enter / уходу из поля
  const [newCat, setNewCat] = useState<string | null>(null);
  const [extraCats, setExtraCats] = useState<string[]>(() =>
    existing && myShop && !myShop.categories.includes(existing.category) ? [existing.category] : [],
  );
  const [name, setName] = useState(existing?.name ?? '');
  const [desc, setDesc] = useState(existing?.desc ?? '');
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [qty, setQty] = useState(existing ? String(existing.qty) : '');
  const [image, setImage] = useState(existing?.image);
  const [imageError, setImageError] = useState('');
  const imageInput = useRef<HTMLInputElement>(null);
  if (!myShop) return null;

  const cats = [...myShop.categories, ...extraCats.filter((c) => !myShop.categories.includes(c))];

  const commitNewCat = () => {
    const name = (newCat ?? '').trim();
    if (name) {
      if (!cats.includes(name)) setExtraCats((x) => [...x, name]);
      setCategory(name);
    }
    setNewCat(null);
  };
  const valid = name.trim().length > 1 && Number(price) > 0 && qty !== '';

  const save = () => {
    saveProduct({
      id: existing?.id,
      shopId: myShop.id,
      category,
      name: name.trim(),
      desc: desc.trim(),
      price: Number(price),
      qty: Number(qty),
      image,
    });
    back();
  };

  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 9);

  return (
    <Screen>
      <Header title={existing ? 'Товар' : 'Новый товар'} />
      <div className="sh-pad sh-stack-16">
        <div className="sh-field">
          {image ? (
            <div className="sh-photo-edit">
              <ProductImage product={{ image, name }} />
              <span className="sh-cover__actions">
                <button type="button" className="sh-cover__replace" onClick={() => imageInput.current?.click()}>
                  Заменить
                </button>
                <button type="button" className="sh-cover__replace" onClick={() => setImage(undefined)}>
                  Убрать
                </button>
              </span>
            </div>
          ) : (
            <button className="sh-upload sh-upload--tall" type="button" onClick={() => imageInput.current?.click()}>
              {Ico.image(22)}
              Картинка товара
              <span className="sh-small sh-muted">лучше на прозрачном фоне — PNG или WEBP</span>
            </button>
          )}
          <ImagePicker inputRef={imageInput} read={readProductPhoto} onPick={setImage} onError={setImageError} />
          {imageError && <span className="sh-field__hint sh-field__hint--error">{imageError}</span>}
        </div>

        <div className="sh-field">
          <span className="sh-field__label">Категория</span>
          <div className="sh-chips sh-chips--wrap">
            {cats.map((c) => (
              <button key={c} type="button" className={`sh-chip ${c === category ? 'sh-chip--active' : ''}`} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
            {newCat === null ? (
              <button type="button" className="sh-chip sh-chip--ghost" onClick={() => setNewCat('')}>
                + вкладка
              </button>
            ) : (
              <input
                className="sh-input sh-input--chip"
                autoFocus
                placeholder="Название"
                value={newCat}
                maxLength={24}
                onChange={(e) => setNewCat(e.target.value)}
                onBlur={commitNewCat}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitNewCat();
                  } else if (e.key === 'Escape') {
                    // отменить ввод, не уходя с экрана
                    e.stopPropagation();
                    setNewCat(null);
                  }
                }}
              />
            )}
          </div>
        </div>

        <Field label="Название" htmlFor="sh-pname">
          <input id="sh-pname" className="sh-input" placeholder="Отмычка × 5" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Описание" htmlFor="sh-pdesc">
          <textarea id="sh-pdesc" className="sh-input sh-textarea" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>
        <div className="sh-two">
          <Field label="Цена, USDL" htmlFor="sh-pprice">
            <input id="sh-pprice" className="sh-input sh-input--mono" inputMode="numeric" placeholder="350" value={price} onChange={(e) => setPrice(digits(e.target.value))} />
          </Field>
          <Field label="В наличии" htmlFor="sh-pqty">
            <input id="sh-pqty" className="sh-input sh-input--mono" inputMode="numeric" placeholder="12" value={qty} onChange={(e) => setQty(digits(e.target.value))} />
          </Field>
        </div>
      </div>
      <Footer>
        <span className="sh-muted sh-small sh-center">Публикуется сразу. Количество уменьшается само при каждой покупке.</span>
        <Btn onClick={save} disabled={!valid}>
          {existing ? 'Сохранить' : 'Опубликовать'}
        </Btn>
      </Footer>
    </Screen>
  );
}

/** 4.4 Продвижение */
export function PromoteScreen() {
  const { myShop, requestPay, promote } = useShallot();
  const [option, setOption] = useState<string>(PROMO_OPTIONS[1].id);
  if (!myShop) return null;
  const opt = PROMO_OPTIONS.find((o) => o.id === option)!;
  const until = new Date(Date.now() + opt.days * 86_400_000).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

  const pay = () =>
    requestPay({
      reason: 'promote',
      amount: opt.price,
      rows: [
        ['За что', 'Продвижение магазина'],
        ['Магазин', myShop.name],
        ['Срок', `${opt.label}, до ${until}`],
      ],
      note: 'Магазин встанет в начало списка сразу после оплаты.',
      onPaid: () => promote(opt.id),
    });

  return (
    <Screen>
      <Header title="Продвижение" />
      <div className="sh-pad sh-stack-16">
        <p className="sh-text">На выбранный срок магазин будет первым в списке на главной. Покупатели не видят, что он продвигается.</p>
        <div className="sh-stack-8">
          <span className="sh-field__label">Так увидят покупатели — первым в списке</span>
          <div className="sh-listrow sh-listrow--card">
            <ShopAvatar shop={myShop} size={48} />
            <span className="sh-listrow__text">
              <span className="sh-listrow__title">{myShop.name}</span>
              <ShopStatus shop={myShop} />
            </span>
            <Rating shop={myShop} compact />
          </div>
        </div>
        <fieldset className="sh-fieldset sh-stack-8">
          <legend className="sh-field__label">Срок</legend>
          {PROMO_OPTIONS.map((o) => (
            <button key={o.id} type="button" className={`sh-option ${o.id === option ? 'sh-option--active' : ''}`} onClick={() => setOption(o.id)} aria-pressed={o.id === option}>
              <span className={`sh-radio ${o.id === option ? 'sh-radio--on' : ''}`} />
              <span className="sh-option__title">{o.label}</span>
              <span className="sh-mono">{usdl(o.price)}</span>
            </button>
          ))}
        </fieldset>
      </div>
      <Footer>
        <span className="sh-muted sh-small sh-center">Оплата из Vault, списание сразу.</span>
        <Btn onClick={pay}>Продвинуть за {usdl(opt.price)}</Btn>
      </Footer>
    </Screen>
  );
}

/** 8.1 Заказ глазами продавца (покупатель оставил контакты) */
export function SellerOrderScreen({ orderId }: { orderId: number }) {
  const { state, markRead } = useShallot();
  const order = state.orders.find((o) => o.id === orderId);
  const [copied, setCopied] = useState(false);
  const unread = order?.unreadSeller ?? 0;
  useEffect(() => {
    if (unread) markRead(orderId, 'seller');
  }, [unread, orderId, markRead]);
  if (!order) return null;
  const unit = Math.round(order.total / order.qty);

  return (
    <Screen>
      <Header
        title={
          <>
            Заказ <span className="sh-mono">#{order.id}</span>
          </>
        }
        sub={`покупатель @${order.buyer} · ${order.when}`}
      />
      <div className="sh-pad sh-stack-12">
        <div className="sh-card sh-stack-12">
          <div className="sh-order-sum sh-order-sum--flat">
            <Thumb size={40} />
            <span className="sh-listrow__text">
              <span className="sh-listrow__title">{order.productName}</span>
              <span className="sh-muted sh-small">
                {order.qty} шт. · {usdl(unit)} за шт.
              </span>
            </span>
          </div>
          <div className="sh-row-between sh-small">
            <span className="sh-muted">Получено на кошелёк магазина</span>
            <span className="sh-mono sh-lime">+{usdl(order.total)}</span>
          </div>
        </div>

        <div className="sh-card sh-stack-8">
          <span className="sh-inline sh-strong">
            {Ico.phone(18)} Покупатель оставил контакты
          </span>
          <p className="sh-text sh-pre">{order.contactText}</p>
        </div>
        <span className="sh-muted sh-small">Чат по этому заказу не открыт: покупатель выбрал связь через контакты.</span>
      </div>
      <Footer>
        <Btn
          variant="secondary"
          onClick={() => {
            setCopied(copyToClipboard(order.contactText ?? ''));
            window.setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? 'Скопировано' : 'Скопировать контакты'}
        </Btn>
      </Footer>
    </Screen>
  );
}

/** 8.2 Товары магазина */
export function SellerProductsScreen() {
  const { state, myShop, push, deleteProduct } = useShallot();
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!myShop) return null;
  const products = state.products.filter((p) => p.shopId === myShop.id);

  return (
    <Screen>
      <Header
        title="Товары"
        right={
          <Btn size="sm" onClick={() => push({ name: 'productEdit' })}>
            {Ico.plus(16)} Новый
          </Btn>
        }
      />
      <div className="sh-pad sh-stack-16">
        {products.length === 0 && <p className="sh-muted sh-small">Товаров пока нет — добавьте первый.</p>}
        {myShop.categories.map((cat) => {
          const list = products.filter((p) => p.category === cat);
          if (!list.length) return null;
          return (
            <div key={cat} className="sh-stack-4">
              <SectionTitle>
                {cat} · {list.length}
              </SectionTitle>
              {list.map((p) => (
                <div key={p.id} className={`sh-listrow ${p.qty === 0 ? 'sh-listrow--dim' : ''}`}>
                  <Thumb size={44} />
                  <span className="sh-listrow__text">
                    <span className="sh-listrow__title">{p.name}</span>
                    <span className="sh-muted sh-small">
                      <span className="sh-mono">{formatSpaced(p.price)}</span> · {p.qty ? `в наличии ${p.qty}` : <span className="sh-red">нет в наличии</span>}
                    </span>
                  </span>
                  {confirm === p.id ? (
                    <Btn variant="danger" size="sm" onClick={() => deleteProduct(p.id)}>
                      Удалить?
                    </Btn>
                  ) : (
                    <>
                      <button className="sh-iconbtn sh-iconbtn--ghost" aria-label={`Изменить «${p.name}»`} onClick={() => push({ name: 'productEdit', productId: p.id })}>
                        {Ico.edit(18)}
                      </button>
                      <button className="sh-iconbtn sh-iconbtn--ghost sh-red" aria-label={`Удалить «${p.name}»`} onClick={() => setConfirm(p.id)}>
                        {Ico.trash(18)}
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </Screen>
  );
}

/** 8.3 Настройки магазина */
export function ShopSettingsScreen() {
  const { state, myShop, updateShop, back, openSheet } = useShallot();
  const [name, setName] = useState(myShop?.name ?? '');
  const [desc, setDesc] = useState(myShop?.desc ?? '');
  const [accent, setAccent] = useState(myShop?.accent ?? 'lime');
  const [layout, setLayout] = useState(myShop?.layout ?? 'grid');
  const [cats, setCats] = useState(myShop?.categories ?? []);
  const [adding, setAdding] = useState<string | null>(null);
  const [confirmCat, setConfirmCat] = useState<string | null>(null);
  const [wallet, setWallet] = useState(myShop?.wallet ?? '');
  const [avatar, setAvatar] = useState(myShop?.avatar);
  const [avatarError, setAvatarError] = useState('');
  const avatarInput = useRef<HTMLInputElement>(null);
  const [cover, setCover] = useState(myShop?.cover);
  const [titleCover, setTitleCover] = useState(myShop?.titleCover);
  const [coverError, setCoverError] = useState('');
  const coverInput = useRef<HTMLInputElement>(null);
  const { deleteProduct } = useShallot();
  if (!myShop) return null;

  const count = (c: string) => state.products.filter((p) => p.shopId === myShop.id && p.category === c).length;
  const walletOk = /^0x[0-9a-fA-F]{40}$/.test(wallet.trim());

  const save = () => {
    // товары из удалённых вкладок удаляются вместе с ними
    state.products
      .filter((p) => p.shopId === myShop.id && !cats.includes(p.category))
      .forEach((p) => deleteProduct(p.id));
    updateShop(myShop.id, { name: name.trim() || myShop.name, desc: desc.trim(), accent, layout, categories: cats, wallet: wallet.trim(), avatar, cover, titleCover });
    back();
  };

  return (
    <Screen>
      <Header title="Настройки магазина" />
      <div className="sh-pad sh-stack-20">
        <div className="sh-field">
          <span className="sh-field__label">Аватарка</span>
          <div className="sh-avatar-edit">
            <ShopAvatar shop={{ name: name || myShop.name, accent, avatar }} size={64} />
            <div className="sh-avatar-edit__actions">
              <Btn variant="secondary" size="sm" type="button" onClick={() => avatarInput.current?.click()}>
                {avatar ? 'Заменить' : 'Загрузить'}
              </Btn>
              {avatar && (
                <Btn variant="ghost" size="sm" type="button" onClick={() => setAvatar(undefined)}>
                  Убрать
                </Btn>
              )}
            </div>
            <input
              ref={avatarInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  setAvatar(await readAvatar(file));
                  setAvatarError('');
                } catch {
                  setAvatarError('Не получилось открыть картинку — попробуйте PNG или JPG');
                }
              }}
            />
          </div>
          <span className={`sh-field__hint ${avatarError ? 'sh-field__hint--error' : ''}`}>
            {avatarError || 'Видна в списке магазинов, на витрине и в чатах. Без аватарки — первая буква названия.'}
          </span>
        </div>

        <div className="sh-field">
          <span className="sh-field__label">Фон магазина</span>
          {hasCover({ cover, titleCover }) ? (
            <div className="sh-cover-preview">
              <ShopCover shop={{ ...myShop, accent, name: name || myShop.name, cover, titleCover }} height={120}>
                <span className="sh-cover__actions">
                  <button type="button" className="sh-cover__replace" onClick={() => coverInput.current?.click()}>
                    Заменить
                  </button>
                  <button
                    type="button"
                    className="sh-cover__replace"
                    onClick={() => {
                      setCover(undefined);
                      setTitleCover(false);
                    }}
                  >
                    Убрать
                  </button>
                </span>
              </ShopCover>
            </div>
          ) : (
            <button type="button" className="sh-upload" onClick={() => coverInput.current?.click()}>
              {Ico.image(22)}
              Загрузить фон магазина
              <span className="sh-small sh-muted">покупатели увидят его вверху витрины</span>
            </button>
          )}
          <ImagePicker inputRef={coverInput} read={readCover} onPick={setCover} onError={setCoverError} />
          <span className={`sh-field__hint ${coverError ? 'sh-field__hint--error' : ''}`}>
            {coverError || 'Лучше широкая картинка 2:1 — края обрежутся по центру. Без фона витрина начинается сразу с названия.'}
          </span>
        </div>
        <Field label="Название" htmlFor="sh-ssname">
          <input id="sh-ssname" className="sh-input" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Описание" htmlFor="sh-ssdesc">
          <textarea id="sh-ssdesc" className="sh-input sh-textarea" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>

        <div className="sh-field">
          <span className="sh-field__label">Внешний вид</span>
          <div className="sh-card sh-stack-12">
            <div className="sh-row-between">
              <span className="sh-muted sh-small">Акцент</span>
              <div className="sh-swatches">
                {ACCENTS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className={`sh-swatch ${accent === a.id ? 'sh-swatch--on' : ''}`}
                    style={{ background: a.color }}
                    aria-label={`Акцент ${a.label}`}
                    aria-pressed={accent === a.id}
                    onClick={() => setAccent(a.id)}
                  >
                    {accent === a.id && Ico.check(16)}
                  </button>
                ))}
              </div>
            </div>
            <div className="sh-row-between">
              <span className="sh-muted sh-small">Товары</span>
              <div className="sh-seg" role="radiogroup" aria-label="Раскладка товаров">
                {(['grid', 'list'] as const).map((l) => (
                  <button key={l} type="button" role="radio" aria-checked={layout === l} className={`sh-seg__item ${layout === l ? 'sh-seg__item--on' : ''}`} onClick={() => setLayout(l)}>
                    {l === 'grid' ? 'Плитка' : 'Список'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="sh-field">
          <span className="sh-field__label">Вкладки категорий</span>
          <div className="sh-card sh-stack-4">
            {cats.map((c) =>
              confirmCat === c ? (
                <div key={c} className="sh-catrow sh-catrow--confirm">
                  <span className="sh-small">
                    Удалить «{c}» вместе с {count(c)} {count(c) === 1 ? 'товаром' : 'товарами'}?
                  </span>
                  <span className="sh-inline">
                    <Btn variant="secondary" size="sm" onClick={() => setConfirmCat(null)}>
                      Отмена
                    </Btn>
                    <Btn
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setCats(cats.filter((x) => x !== c));
                        setConfirmCat(null);
                      }}
                    >
                      Удалить
                    </Btn>
                  </span>
                </div>
              ) : (
                <div key={c} className="sh-row-between sh-catrow">
                  <span className="sh-inline">
                    <span className="sh-muted">{Ico.grip(16)}</span>
                    {c}
                    <span className="sh-muted sh-small">{count(c)}</span>
                  </span>
                  <button
                    type="button"
                    className="sh-iconbtn sh-iconbtn--ghost sh-red"
                    aria-label={`Удалить вкладку «${c}»`}
                    onClick={() => (count(c) > 0 ? setConfirmCat(c) : setCats(cats.filter((x) => x !== c)))}
                  >
                    {Ico.trash(16)}
                  </button>
                </div>
              ),
            )}
            {adding === null ? (
              <button type="button" className="sh-link sh-link--left" onClick={() => setAdding('')}>
                + Добавить вкладку
              </button>
            ) : (
              <input
                className="sh-input sh-input--sm"
                autoFocus
                placeholder="Название вкладки"
                value={adding}
                onChange={(e) => setAdding(e.target.value)}
                onBlur={() => {
                  if (adding.trim() && !cats.includes(adding.trim())) setCats([...cats, adding.trim()]);
                  setAdding(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
            )}
          </div>
        </div>

        <Field
          label="Кошелёк для оплат"
          htmlFor="sh-sswallet"
          tone={walletOk ? undefined : 'error'}
          hint={walletOk ? 'Новые оплаты будут приходить на этот адрес.' : 'Адрес должен начинаться с 0x и содержать 42 символа'}
        >
          <input id="sh-sswallet" className="sh-input sh-input--mono sh-input--sm" value={wallet} onChange={(e) => setWallet(e.target.value)} />
        </Field>

        <Btn onClick={save} disabled={!walletOk}>
          Сохранить
        </Btn>

        <div className="sh-field sh-danger-zone">
          <span className="sh-field__label">Удаление магазина</span>
          <span className="sh-small sh-muted">Магазин, товары и отзывы пропадут. Профиль останется.</span>
          <Btn variant="danger-soft" onClick={() => openSheet({ kind: 'deleteShop', shopId: myShop.id })}>
            Удалить магазин
          </Btn>
        </div>
      </div>
    </Screen>
  );
}

