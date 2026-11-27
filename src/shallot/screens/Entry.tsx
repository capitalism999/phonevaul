import { useState } from 'react';
import logo from '../../assets/shallot/logo.svg';
import { isValidNick, PRICES } from '../data';
import { useShallot } from '../store';
import { Btn, Field, Footer, Rows, usdl } from '../ui';

/** Логотип Shallot 99 — луковица из символов */
const ASCII_LOGO = String.raw`
       )
      (_)
    .-' '-.
   /  .-.  \
  |  ( @ )  |
   \  '-'  /
    '-._.-'
  [ .onion ]`.slice(1);

/** 1.1 Вход: ник и оплата */
export function EntryScreen() {
  const { requestPay, register, state, variant } = useShallot();
  const [nick, setNick] = useState('');
  const taken = state.profiles.some((p) => p.nick === nick);
  const valid = isValidNick(nick) && !taken;
  const showError = nick.length > 0 && !valid;

  const pay = () =>
    requestPay({
      reason: 'entry',
      amount: PRICES.entry,
      rows: [
        ['За что', 'Вход + профиль'],
        ['Ник', nick],
      ],
      note: 'Списание произойдёт сразу. Деньги за вход не возвращаются.',
      onPaid: () => register(nick),
    });

  return (
    <div className="sh-screen sh-entry">
      <div className="sh-screen__body sh-entry__body">
        <div className="sh-entry__brand">
          {variant === 'retro' ? (
            <pre className="sh-ascii" aria-hidden>{ASCII_LOGO}</pre>
          ) : (
            <img src={logo} width={85} height={85} alt="" />
          )}
          <h1 className="sh-entry__title">{variant === 'retro' ? 'SHALLOT v0.99' : 'Shallot Browser'}</h1>
          <p className="sh-entry__lead">Анонимный маркет. Магазины открывают игроки, оплата только в USDL.</p>
        </div>

        <Field
          label="Имя пользователя"
          htmlFor="sh-nick"
          tone={showError ? 'error' : undefined}
          hint={
            showError
              ? taken
                ? 'Этот ник уже занят'
                : 'Только латиница, цифры и _, от 3 до 20 символов'
              : 'Ник видят все. Имя персонажа не показывается нигде.'
          }
        >
          <input
            id="sh-nick"
            className={`sh-input sh-input--mono ${showError ? 'sh-input--error' : ''}`}
            placeholder="ghost_runner"
            autoComplete="off"
            spellCheck={false}
            value={nick}
            onChange={(e) => setNick(e.target.value.toLowerCase().replace(/\s/g, ''))}
          />
        </Field>

        <Rows
          rows={[
            ['Вход и первый профиль', usdl(PRICES.entry)],
            ['Оплата', 'из Vault'],
          ]}
        />
      </div>

      <Footer>
        <Btn onClick={pay} disabled={!valid}>
          Оплатить вход · {usdl(PRICES.entry)}
        </Btn>
      </Footer>
    </div>
  );
}
