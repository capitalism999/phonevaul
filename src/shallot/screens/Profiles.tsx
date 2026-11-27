import { useState } from 'react';
import { isValidNick, PRICES } from '../data';
import { Ico } from '../icons';
import { useShallot } from '../store';
import { Btn, Field, Footer, Header, Rows, Screen, usdl } from '../ui';

function Avatar({ nick, active, size = 44 }: { nick: string; active?: boolean; size?: number }) {
  return (
    <span className={`sh-avatar ${active ? 'sh-avatar--active' : ''}`} style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden>
      {nick[0]?.toUpperCase()}
    </span>
  );
}

/** 5.1 Профили */
export function ProfilesScreen() {
  const { state, push, switchProfile, goTab } = useShallot();

  return (
    <Screen tabbar>
      <div className="sh-pad sh-stack-12">
        <h1 className="sh-title sh-title--page">Профили</h1>
        <p className="sh-muted sh-small">Другие игроки не видят, что эти профили принадлежат одному персонажу.</p>

        {state.profiles.map((p) => {
          const active = p.nick === state.activeNick;
          const shop = state.shops.find((s) => s.id === p.shopId);
          const bought = state.orders.filter((o) => o.buyer === p.nick).length;
          return (
            <div key={p.nick} className={`sh-profile ${active ? 'sh-profile--active' : ''}`}>
              <div className="sh-profile__head">
                <Avatar nick={p.nick} active={active} />
                <span className="sh-listrow__text">
                  <span className="sh-listrow__title sh-mono">@{p.nick}</span>
                  <span className="sh-muted sh-small">
                    {active && <span className="sh-lime">активный · </span>}
                    {bought} {bought === 1 ? 'покупка' : bought >= 2 && bought <= 4 ? 'покупки' : 'покупок'} · {shop ? `магазин «${shop.name}»` : 'магазина нет'}
                  </span>
                </span>
                <button className="sh-iconbtn sh-iconbtn--ghost" aria-label={`Редактировать профиль @${p.nick}`} onClick={() => push({ name: 'profileEdit', nick: p.nick })}>
                  {Ico.edit(18)}
                </button>
              </div>
              {active ? (
                !shop && (
                  <button className="sh-profile__action" onClick={() => push({ name: 'shopCreate' })}>
                    Открыть магазин · {usdl(PRICES.shop)}
                  </button>
                )
              ) : (
                <button
                  className="sh-profile__action"
                  onClick={() => {
                    switchProfile(p.nick);
                    if (shop) goTab('seller');
                  }}
                >
                  Переключиться
                </button>
              )}
            </div>
          );
        })}

        <button className="sh-addrow" onClick={() => push({ name: 'profileNew' })}>
          {Ico.plus(18)} Новый профиль · {usdl(PRICES.profile)}
        </button>
      </div>
    </Screen>
  );
}

/** 5.2 Новый профиль */
export function ProfileNewScreen() {
  const { state, requestPay, createProfile } = useShallot();
  const [nick, setNick] = useState('');
  const taken = state.profiles.some((p) => p.nick === nick) || state.shops.some((s) => s.ownerNick === nick);
  const valid = isValidNick(nick) && !taken;

  const hint = !nick
    ? 'Изменить ник потом будет нельзя.'
    : taken
      ? 'Этот ник уже занят'
      : valid
        ? 'Ник свободен · изменить его потом будет нельзя'
        : 'Только латиница, цифры и _, от 3 до 20 символов';

  const pay = () =>
    requestPay({
      reason: 'profile',
      amount: PRICES.profile,
      rows: [
        ['За что', 'Дополнительный профиль'],
        ['Ник', nick],
      ],
      note: 'Ник нельзя будет изменить после создания.',
      onPaid: () => createProfile(nick),
    });

  return (
    <Screen>
      <Header title="Новый профиль" />
      <div className="sh-pad sh-stack-16">
        <p className="sh-text">Отдельный ник со своими покупками, отзывами и магазином. Удобно, если старый ник засветился.</p>
        <Field label="Ник" htmlFor="sh-newnick" tone={!nick ? undefined : valid ? 'ok' : 'error'} hint={hint}>
          <input
            id="sh-newnick"
            className={`sh-input sh-input--mono ${nick && !valid ? 'sh-input--error' : ''}`}
            placeholder="quiet_hands"
            spellCheck={false}
            value={nick}
            onChange={(e) => setNick(e.target.value.toLowerCase().replace(/\s/g, ''))}
          />
        </Field>
      </div>
      <Footer>
        <Rows rows={[['Дополнительный профиль', usdl(PRICES.profile)]]} />
        <Btn onClick={pay} disabled={!valid}>
          Оплатить и создать
        </Btn>
      </Footer>
    </Screen>
  );
}

/** 5.3 Редактирование профиля */
export function ProfileEditScreen({ nick }: { nick: string }) {
  const { state, updateProfile, back, openSheet } = useShallot();
  const profile = state.profiles.find((p) => p.nick === nick);
  const [bio, setBio] = useState(profile?.bio ?? '');
  if (!profile) return null;

  return (
    <Screen>
      <Header title="Профиль" />
      <div className="sh-pad sh-stack-20">
        <div className="sh-inline sh-gap-16">
          <Avatar nick={nick} active={nick === state.activeNick} size={64} />
          <Btn variant="secondary" size="sm">
            Сменить аватар
          </Btn>
        </div>
        <div className="sh-field">
          <span className="sh-field__label">Ник</span>
          <div className="sh-input sh-input--locked sh-input--mono">
            @{nick}
            {Ico.lock(16)}
          </div>
          <span className="sh-field__hint">Ник изменить нельзя. Нужен другой — создайте новый профиль.</span>
        </div>
        <Field label="О себе" htmlFor="sh-pbio">
          <textarea id="sh-pbio" className="sh-input sh-textarea" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        </Field>
      </div>
      <Footer>
        <button className="sh-link sh-red sh-center" onClick={() => openSheet({ kind: 'deleteProfile', nick })}>
          Удалить профиль
        </button>
        <Btn
          onClick={() => {
            updateProfile(nick, bio.trim());
            back();
          }}
        >
          Сохранить
        </Btn>
      </Footer>
    </Screen>
  );
}
