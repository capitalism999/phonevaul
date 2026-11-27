import { useState } from 'react';
import { formatSpaced, shortAddress } from '../utils/format';
import { PRICES } from './data';
import { Ico } from './icons';
import { useShallot, type PaySpec } from './store';
import { Btn, Field, MonoAmount, ProductThumb, Rows, SheetFrame, usdl } from './ui';

/** Все шторки Shallot */
export function Sheets() {
  const { sheet, closeSheet } = useShallot();
  if (!sheet) return null;
  switch (sheet.kind) {
    case 'pay':
      return <PaySheet spec={sheet.spec} />;
    case 'buy':
      return <BuySheet productId={sheet.productId} />;
    case 'noFunds':
      return <NoFundsSheet need={sheet.need} />;
    case 'deleteProfile':
      return <DeleteProfileSheet nick={sheet.nick} />;
    case 'deleteShop':
      return <DeleteShopSheet shopId={sheet.shopId} />;
    default:
      return <SheetFrame label="" onClose={closeSheet}>{null}</SheetFrame>;
  }
}

/** 1.2 / 6.1 / 6.2 / 6.3 Оплата из Vault */
function PaySheet({ spec }: { spec: PaySpec }) {
  const { state, closeSheet, confirmPay } = useShallot();
  const [busy, setBusy] = useState(false);
  const left = state.wallet.balance - spec.amount;

  return (
    <SheetFrame label="Оплата из Vault" onClose={busy ? () => {} : closeSheet}>
      <div className="sh-sheet__head">
        <span className="sh-sheet__icon sh-sheet__icon--lime">{Ico.wallet(24)}</span>
        <span className="sh-stack-2">
          <span className="sh-sheet__title">Оплата из Vault</span>
          <span className="sh-muted sh-small sh-mono">
            {shortAddress(state.wallet.address)} · баланс {formatSpaced(state.wallet.balance)}
          </span>
        </span>
      </div>

      <div className="sh-paybig">
        <span className="sh-muted sh-small">К оплате</span>
        <MonoAmount value={spec.amount} className="sh-paybig__value" curClassName="sh-lime" />
      </div>

      <Rows rows={[...spec.rows, ['Останется', left >= 0 ? usdl(left) : <span className="sh-red">не хватает</span>]]} />
      <span className="sh-muted sh-small sh-center">{spec.note}</span>

      <div className="sh-two">
        <Btn variant="secondary" onClick={closeSheet} disabled={busy}>
          Отмена
        </Btn>
        <Btn
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await confirmPay(spec);
            setBusy(false);
          }}
        >
          {busy ? 'Оплата…' : 'Оплатить'}
        </Btn>
      </div>
    </SheetFrame>
  );
}

/** 2.4 Подтверждение покупки */
function BuySheet({ productId }: { productId: string }) {
  const { state, closeSheet, requestPay, buy } = useShallot();
  const product = state.products.find((p) => p.id === productId);
  const shop = state.shops.find((s) => s.id === product?.shopId);
  const [contact, setContact] = useState<'chat' | 'contacts'>('chat');
  const [contactText, setContactText] = useState('');
  if (!product || !shop) return null;

  const canPay = contact === 'chat' || contactText.trim().length > 3;

  const pay = () =>
    requestPay({
      reason: 'purchase',
      amount: product.price,
      rows: [
        ['За что', `${product.name} × 1`],
        ['Магазин', shop.name],
      ],
      note: 'USDL уйдёт продавцу сразу. Отменить покупку нельзя.',
      onPaid: () => buy(product.id, contact, contactText.trim() || undefined),
    });

  return (
    <SheetFrame label="Подтверждение покупки" onClose={closeSheet}>
      <div className="sh-sheet__head">
        <ProductThumb product={product} size={52} />
        <span className="sh-stack-2">
          <span className="sh-sheet__title">{product.name}</span>
          <span className="sh-muted sh-small">{shop.name} · 1 шт.</span>
        </span>
      </div>

      <Rows rows={[['Цена', usdl(product.price)], ['Комиссия кошелька', '0 USDL']]} total={['Спишется', usdl(product.price)]} />

      <fieldset className="sh-fieldset sh-stack-8">
        <legend className="sh-field__label">Как связаться с продавцом</legend>
        {(
          [
            ['chat', 'Анонимный чат заказа', 'откроется сразу после оплаты'],
            ['contacts', 'Оставить свои контакты', 'номер, место встречи и т.п.'],
          ] as const
        ).map(([id, title, sub]) => (
          <button key={id} type="button" className={`sh-option ${contact === id ? 'sh-option--active' : ''}`} onClick={() => setContact(id)} aria-pressed={contact === id}>
            <span className={`sh-radio ${contact === id ? 'sh-radio--on' : ''}`} />
            <span className="sh-stack-2 sh-option__text">
              <span className="sh-option__title">{title}</span>
              <span className="sh-muted sh-small">{sub}</span>
            </span>
          </button>
        ))}
        {contact === 'contacts' && (
          <textarea
            className="sh-input sh-textarea"
            rows={2}
            autoFocus
            placeholder="Тел. 555-0142, встреча у доков после 22:00"
            value={contactText}
            onChange={(e) => setContactText(e.target.value)}
          />
        )}
      </fieldset>

      <span className="sh-amber-text sh-small sh-center">USDL уйдёт продавцу сразу. Отменить покупку нельзя.</span>
      <div className="sh-two">
        <Btn variant="secondary" onClick={closeSheet}>
          Отмена
        </Btn>
        <Btn onClick={pay} disabled={!canPay}>
          Оплатить
        </Btn>
      </div>
    </SheetFrame>
  );
}

/** 6.4 Недостаточно USDL */
function NoFundsSheet({ need }: { need: number }) {
  const { state, closeSheet } = useShallot();
  const have = state.wallet.balance;
  return (
    <SheetFrame label="Недостаточно USDL" onClose={closeSheet}>
      <div className="sh-sheet__center">
        <span className="sh-sheet__icon sh-sheet__icon--red">{Ico.wallet(26)}</span>
        <h2 className="sh-sheet__title">Недостаточно USDL</h2>
        <p className="sh-muted sh-small">На кошельке меньше, чем нужно для оплаты. Деньги не списаны.</p>
      </div>
      <Rows
        rows={[
          ['Нужно', usdl(need)],
          ['На кошельке', usdl(have)],
        ]}
        total={['Не хватает', <span className="sh-red-soft">{usdl(Math.max(0, need - have))}</span>]}
      />
      <span className="sh-small sh-center sh-soft">Пополнить можно в Vault: купить USDL с банковского счёта или получить перевод.</span>
      <Btn variant="secondary" onClick={closeSheet}>
        Понятно
      </Btn>
    </SheetFrame>
  );
}

/** 5.4 Удаление профиля */
function DeleteProfileSheet({ nick }: { nick: string }) {
  const { state, closeSheet, deleteProfile } = useShallot();
  const [confirm, setConfirm] = useState('');
  const profile = state.profiles.find((p) => p.nick === nick);
  const shop = state.shops.find((s) => s.id === profile?.shopId);

  return (
    <SheetFrame label="Удаление профиля" onClose={closeSheet}>
      <div className="sh-sheet__center">
        <span className="sh-sheet__icon sh-sheet__icon--red">{Ico.trash(26)}</span>
        <h2 className="sh-sheet__title">
          Удалить <span className="sh-mono">@{nick}</span>?
        </h2>
      </div>
      <ul className="sh-bullets">
        <li>Ник пропадёт, войти в этот профиль будет нельзя.</li>
        <li>Чаты заказов закроются.</li>
        <li>{shop ? `Магазин «${shop.name}» закроется, отзывы останутся.` : 'Ваши отзывы останутся без ника.'}</li>
        <li>{usdl(PRICES.profile)} за профиль не возвращаются.</li>
      </ul>
      <Field label="Введите ник, чтобы подтвердить" htmlFor="sh-confirmnick">
        <input id="sh-confirmnick" className="sh-input sh-input--mono sh-input--sunken" placeholder={nick} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <div className="sh-two">
        <Btn variant="secondary" onClick={closeSheet}>
          Отмена
        </Btn>
        <Btn variant="danger" disabled={confirm.replace(/^@/, '') !== nick} onClick={() => deleteProfile(nick)}>
          Удалить
        </Btn>
      </div>
    </SheetFrame>
  );
}

/** 8.4 Удаление магазина */
function DeleteShopSheet({ shopId }: { shopId: string }) {
  const { state, closeSheet, deleteShop } = useShallot();
  const [confirm, setConfirm] = useState('');
  const shop = state.shops.find((s) => s.id === shopId);
  if (!shop) return null;
  const products = state.products.filter((p) => p.shopId === shopId).length;

  return (
    <SheetFrame label="Удаление магазина" onClose={closeSheet}>
      <div className="sh-sheet__center">
        <span className="sh-sheet__icon sh-sheet__icon--red">{Ico.trash(26)}</span>
        <h2 className="sh-sheet__title">Удалить «{shop.name}»?</h2>
      </div>
      <ul className="sh-bullets">
        <li>Магазин пропадёт из маркета и поиска.</li>
        <li>
          {products} товаров и {shop.reviewsCount} отзывов удалятся.
        </li>
        <li>Чаты открытых заказов закроются.</li>
        <li>{usdl(PRICES.shop)} за открытие не возвращаются.</li>
      </ul>
      <Field label="Введите название магазина, чтобы подтвердить" htmlFor="sh-confirmshop">
        <input id="sh-confirmshop" className="sh-input sh-input--sunken" placeholder={shop.name} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <div className="sh-two">
        <Btn variant="secondary" onClick={closeSheet}>
          Отмена
        </Btn>
        <Btn variant="danger" disabled={confirm.trim() !== shop.name} onClick={() => deleteShop(shopId)}>
          Удалить
        </Btn>
      </div>
    </SheetFrame>
  );
}
