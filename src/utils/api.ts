import type { Transaction } from '../data/types';
import { fetchNui, isEnvBrowser } from './nui';

export interface OpResult {
  ok: boolean;
  /** Созданная операция (Lua должен вернуть её при успехе) */
  tx?: Transaction;
  /** Текст ошибки для пользователя */
  error?: string;
}

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** 0x + 40 hex-символов */
export function isValidAddress(value: string): boolean {
  return /^0x[0-9a-fA-F]{40}$/.test(value.trim());
}

/**
 * Перевод USDL. В игре: fetchNui('vault:send', { to, amount }) → { ok, tx?, error? }.
 * Списание и проверки обязательно делать на сервере.
 */
export async function sendUsdl(to: string, amount: number): Promise<OpResult> {
  if (isEnvBrowser()) {
    await wait(900);
    return {
      ok: true,
      tx: { id: `local-${Date.now()}`, type: 'sent', amount, counterparty: to, timestamp: Date.now(), status: 'done' },
    };
  }
  return (await fetchNui<OpResult>('vault:send', { to, amount })) ?? { ok: false, error: 'Нет ответа от сервера' };
}

/** Покупка USDL с банковского счёта. В игре: fetchNui('vault:buy', { amount }) → { ok, tx?, error? } */
export async function buyUsdl(amount: number): Promise<OpResult> {
  if (isEnvBrowser()) {
    await wait(900);
    return {
      ok: true,
      tx: {
        id: `local-${Date.now()}`,
        type: 'purchase',
        amount,
        note: 'Оплата с банковского счёта',
        timestamp: Date.now(),
        status: 'done',
      },
    };
  }
  return (await fetchNui<OpResult>('vault:buy', { amount })) ?? { ok: false, error: 'Нет ответа от сервера' };
}
